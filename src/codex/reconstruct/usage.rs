use crate::domain::MAX_SAFE_JSON_INTEGER;
use serde_json::Value;

#[derive(Clone, Copy, PartialEq)]
struct Counters([u64; 6]);

impl Counters {
    // Unlike normal usage reporting, corroboration cannot use partial counts or defaults.
    fn read(value: &Value) -> Option<Self> {
        let count = |key: &str| {
            value
                .get(key)?
                .as_u64()
                .filter(|n| *n <= MAX_SAFE_JSON_INTEGER)
        };
        let input = count("input_tokens")?;
        let read = count("cached_input_tokens")?;
        let write = count("cache_write_input_tokens")?;
        let output = count("output_tokens")?;
        let reasoning = count("reasoning_output_tokens")?;
        let total = count("total_tokens")?;
        (total > 0 && read + write <= input && reasoning <= output && input + output == total)
            .then_some(Self([input, read, write, output, reasoning, total]))
    }

    fn increase_from(self, previous: Self, last: Self) -> bool {
        self.0
            .into_iter()
            .zip(previous.0)
            .zip(last.0)
            .all(|((now, before), delta)| now.checked_sub(before) == Some(delta))
    }
}

#[derive(Default)]
pub(super) struct Evidence {
    baseline: Option<Counters>,
    pending: Option<Counters>,
    confirmed: Option<Counters>,
}

impl Evidence {
    pub(super) fn record(&mut self, payload: &Value, turn: &str) {
        self.confirmed = None;
        let usage = Counters::read(&payload["usage"]);
        if self.pending.is_some()
            || usage.is_none()
            || payload["response_id"]
                .as_str()
                .is_none_or(|id| id.trim().is_empty())
            || turn.trim().is_empty()
            || payload["turn_id"].as_str() != Some(turn)
        {
            // No further record can corroborate this interval without a new baseline.
            *self = Self::default();
        } else {
            self.pending = usage;
        }
    }

    pub(super) fn repeated(&mut self, info: &Value) -> bool {
        let previous = std::mem::take(self);
        let (Some(last), Some(total)) = (
            Counters::read(&info["last_token_usage"]),
            Counters::read(&info["total_token_usage"]),
        ) else {
            return false;
        };
        if total.0.iter().zip(last.0).any(|(&sum, n)| sum < n) {
            return false;
        }
        self.baseline = Some(total);
        if previous.pending == Some(last)
            && previous
                .baseline
                .is_some_and(|before| total.increase_from(before, last))
        {
            self.confirmed = Some(last);
        }
        previous.confirmed == Some(last) && previous.baseline == Some(total)
    }
}
