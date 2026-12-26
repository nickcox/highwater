//! Direct contributions from one session revision. The caller owns its identity.
use std::collections::BTreeMap;

use chrono::{DateTime, Local, NaiveDate};

use crate::{
    analysis,
    domain::{Harness, NormalizedModelCall, MAX_SAFE_JSON_INTEGER},
    pricing::{CostAssessment, CostKind, CostRule},
};

/// None as a date means undated. None as a collection means unavailable, not empty.
#[derive(Debug, PartialEq)]
pub(crate) struct Daily {
    pub calls: Option<Vec<CallSubtotal>>,
    pub prompts: Option<BTreeMap<Option<NaiveDate>, u64>>,
}

#[derive(Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub(crate) struct CallSubtotal {
    pub date: Option<NaiveDate>,
    pub model: Option<String>,
    pub provider: Option<String>,
    pub totals: Totals,
}

#[derive(Debug, Default, PartialEq, serde::Serialize, serde::Deserialize)]
pub(crate) struct Totals {
    pub calls: u64,
    /// Entries known to combine several calls. Each still counts once in `calls`.
    pub combined_entries: u64,
    /// Excluded from all three measurements, not counted again in missing counts.
    pub failed_placeholders: u64,
    pub peak_input: Option<u64>,
    pub recorded: Cost,
    pub estimated: Cost,
    pub api_equivalent: Cost,
    pub free: u64,
    pub missing_time: u64,
    pub missing_usage: u64,
    pub no_price: u64,
    pub tokens: Sample,
    pub cache: Sample,
}

/// Each exclusion is counted once. For tokens the second counter is output;
/// for cache it is explicit reads. Input eligibility differs between the two.
#[derive(Debug, Default, PartialEq, serde::Serialize, serde::Deserialize)]
pub(crate) struct Sample {
    pub qualifying: u64,
    pub missing_input: u64,
    pub missing_second: u64,
    pub missing_both: u64,
    /// Cache policy or normalised counters do not establish a usable pair.
    pub unavailable: u64,
    /// None with qualifying calls means the sums exceeded the safe integer range.
    pub sums: Option<(u64, u64)>,
}

impl Sample {
    fn add_cache(&mut self, call: &NormalizedModelCall, harness: Harness) {
        let usage = &call.reported_usage;
        let input = analysis::cache_input(call, harness);
        if input.is_some() {
            self.add(input, usage.cache_read);
            return;
        }

        // A rejected denominator does not imply missing input. Inclusive readers
        // can default absent reads to zero or drop inconsistent buckets entirely.
        let has_input = usage.input.is_some() || usage.input_total.is_some();
        if has_input && usage.cache_read.is_none() {
            self.missing_second += 1;
        } else if has_input
            || matches!(
                harness,
                Harness::Codex | Harness::Copilot | Harness::VsCodeCopilot
            )
        {
            self.unavailable += 1;
        } else {
            self.add(None, usage.cache_read);
        }
    }

    fn add(&mut self, input: Option<u64>, second: Option<u64>) {
        match (input, second) {
            (None, None) => self.missing_both += 1,
            (None, Some(_)) => self.missing_input += 1,
            (Some(_), None) => self.missing_second += 1,
            (Some(input), Some(second)) => {
                if self.qualifying == 0 {
                    self.sums = Some((0, 0));
                }
                self.qualifying += 1;
                self.sums = self.sums.and_then(|(a, b)| {
                    let pair = (a.checked_add(input)?, b.checked_add(second)?);
                    (pair.0 <= MAX_SAFE_JSON_INTEGER && pair.1 <= MAX_SAFE_JSON_INTEGER)
                        .then_some(pair)
                });
            }
        }
    }
}

#[derive(Debug, Default, PartialEq, serde::Serialize, serde::Deserialize)]
pub(crate) struct Cost {
    pub qualifying: u64,
    /// Unrounded USD. None with qualifying calls means overflow.
    #[serde(with = "exact_bounds")]
    pub bounds: Option<(f64, f64)>,
}

// Preserve unrounded amounts without changing the JSON parser for source readers.
mod exact_bounds {
    use serde::{Deserialize, Deserializer, Serialize, Serializer};

    pub(super) fn serialize<S: Serializer>(
        bounds: &Option<(f64, f64)>,
        s: S,
    ) -> Result<S::Ok, S::Error> {
        bounds.map(|(a, b)| (a.to_bits(), b.to_bits())).serialize(s)
    }

    pub(super) fn deserialize<'de, D: Deserializer<'de>>(
        d: D,
    ) -> Result<Option<(f64, f64)>, D::Error> {
        Ok(Option::<(u64, u64)>::deserialize(d)?
            .map(|(a, b)| (f64::from_bits(a), f64::from_bits(b))))
    }
}

impl Cost {
    fn add(&mut self, assessment: &CostAssessment) {
        if self.qualifying == 0 {
            self.bounds = Some((0.0, 0.0));
        }
        self.qualifying += 1;
        self.bounds = self.bounds.and_then(|(low, high)| {
            let amount = assessment.amount?;
            let low = low + amount;
            let high = high + assessment.amount_high.unwrap_or(amount);
            (low.is_finite() && high.is_finite()).then_some((low, high))
        });
    }
}

impl Totals {
    fn add(&mut self, call: &NormalizedModelCall, harness: Harness, cost: &CostAssessment) {
        self.calls += 1;
        if call.reported_usage.combined_rounds
            || matches!(
                call.stop_reason.as_deref(),
                Some("web-search-aggregate" | "compaction-aggregate")
            )
        {
            self.combined_entries += 1;
        }
        let usage = &call.reported_usage;
        if usage.placeholder.is_some() {
            self.failed_placeholders += 1;
            return;
        }
        let input = usage.prompt().total();
        self.peak_input = self.peak_input.max(input);
        self.tokens.add(input, usage.output);
        self.cache.add_cache(call, harness);
        match cost.kind {
            CostKind::Recorded => self.recorded.add(cost),
            CostKind::Estimated => self.estimated.add(cost),
            CostKind::ApiEquivalent => self.api_equivalent.add(cost),
            CostKind::Free => self.free += 1,
            CostKind::Unknown => match cost.rule {
                CostRule::MissingTime => self.missing_time += 1,
                CostRule::MissingUsage => self.missing_usage += 1,
                _ => self.no_price += 1,
            },
        }
    }
}

pub(crate) fn local_date(ms: i64) -> Option<NaiveDate> {
    let utc = DateTime::from_timestamp_millis(ms)?;
    let local = utc.with_timezone(&Local);
    Some(utc.naive_utc().checked_add_offset(*local.offset())?.date())
}

/// Supply only calls and accepted prompt events belonging to this revision.
/// Forks without a recognised parent are not children. A successful empty read
/// is Some(empty); a failed or missing read is None. The ordinary figures summary
/// and the daily groups use the same cost assessments.
pub(crate) fn calculate_with_cost(
    harness: Harness,
    is_child: bool,
    calls: Option<&[NormalizedModelCall]>,
    prompts: Option<impl IntoIterator<Item = Option<i64>>>,
) -> (Daily, Option<crate::api::CostTotals>) {
    let (calls, summary) = calls
        .map(|calls| {
            // Borrow names while grouping so repeated calls allocate no new keys.
            let mut groups = BTreeMap::new();
            let summary = crate::pricing::summarize(calls.iter().map(|call| {
                let cost = analysis::assess_cost(call, harness);
                let date = call
                    .timestamps
                    .recorded_at_ms
                    .and_then(local_date)
                    .or_else(|| call.timestamps.started_at_ms.and_then(local_date));
                let key = (
                    date,
                    call.target.model.as_deref(),
                    call.target.provider.as_deref(),
                );
                groups
                    .entry(key)
                    .or_insert_with(Totals::default)
                    .add(call, harness, &cost);
                cost
            }));
            let rows = groups
                .into_iter()
                .map(|((date, model, provider), totals)| CallSubtotal {
                    date,
                    model: model.map(str::to_owned),
                    provider: provider.map(str::to_owned),
                    totals,
                })
                .collect();
            (rows, summary)
        })
        .unzip();
    let prompts = prompts.and_then(|events| {
        let mut counts = BTreeMap::new();
        if !is_child {
            for timestamp in events {
                let count = counts
                    .entry(timestamp.and_then(local_date))
                    .or_insert(0_u64);
                *count = count.checked_add(1)?;
            }
        }
        Some(counts)
    });
    (Daily { calls, prompts }, summary)
}

#[cfg(test)]
mod tests;
#[cfg(all(test, unix))]
pub(crate) use tests::sydney_rules;
