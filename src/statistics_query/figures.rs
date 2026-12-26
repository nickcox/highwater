use super::Error;
use crate::{
    domain::MAX_SAFE_JSON_INTEGER,
    statistics::{Cost, Sample, Totals},
};

#[derive(Clone, Copy, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Metric {
    #[default]
    Cost,
    Tokens,
    PerPrompt,
    CacheShare,
}

/// Read availability applies to every date. Unread calls cannot be assigned
/// to a model or provider. See the overall counts for those exclusions.
#[derive(Default, Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
pub struct Missing {
    pub calls: usize,
    pub prompts: usize,
}

#[derive(Default, Debug)]
pub struct Figures {
    pub totals: Totals,
    pub active: usize,
    pub prompts: u64,
    pub missing: Missing,
    // Each session is visited in full before the next one starts.
    last: Option<usize>,
}

impl Figures {
    pub(super) fn calls(&mut self, session: usize, totals: &Totals) -> Result<(), Error> {
        if self.last != Some(session) {
            self.last = Some(session);
            self.active += 1;
        }
        merge(&mut self.totals, totals)
    }

    /// None means no usable value. Check calls for activity, prompts for a
    /// denominator and missing for incomplete reads before displaying a value.
    pub fn value(&self, metric: Metric) -> Option<f64> {
        let t = &self.totals;
        match metric {
            Metric::Cost => Some(bounds(t)?.0),
            Metric::Tokens => {
                let (input, output) = t.tokens.sums?;
                safe(input, output).map(|n| n as f64)
            }
            Metric::PerPrompt => {
                if self.prompts == 0 {
                    return None;
                }
                Some(bounds(t)?.0 / self.prompts as f64)
            }
            Metric::CacheShare => {
                let (input, reads) = t.cache.sums?;
                (input > 0).then_some(reads as f64 / input as f64)
            }
        }
    }
}

pub fn bounds(t: &Totals) -> Option<(f64, f64)> {
    let mut total = (0., 0.);
    let mut measured = t.free != 0;
    for cost in [&t.recorded, &t.estimated, &t.api_equivalent] {
        if cost.qualifying != 0 {
            total = add_bounds(total, cost.bounds?)?;
            measured = true;
        }
    }
    measured.then_some(total)
}

fn add_bounds(a: (f64, f64), b: (f64, f64)) -> Option<(f64, f64)> {
    let pair = (a.0 + b.0, a.1 + b.1);
    (b.0 >= 0. && b.1 >= b.0 && pair.0.is_finite() && pair.1.is_finite()).then_some(pair)
}

fn safe(a: u64, b: u64) -> Option<u64> {
    a.checked_add(b).filter(|n| *n <= MAX_SAFE_JSON_INTEGER)
}

pub(super) fn count(a: &mut u64, b: u64) -> Result<(), Error> {
    *a = safe(*a, b).ok_or(Error::UnsafeCount)?;
    Ok(())
}

fn cost(a: &mut Cost, b: &Cost) -> Result<(), Error> {
    if b.qualifying != 0 {
        let previous = if a.qualifying == 0 {
            Some((0., 0.))
        } else {
            a.bounds
        };
        a.bounds = previous.zip(b.bounds).and_then(|(x, y)| add_bounds(x, y));
        count(&mut a.qualifying, b.qualifying)?;
    }
    Ok(())
}

fn sample(a: &mut Sample, b: &Sample, cache: bool) -> Result<(), Error> {
    if b.qualifying != 0 {
        let previous = if a.qualifying == 0 {
            Some((0, 0))
        } else {
            a.sums
        };
        a.sums = previous.zip(b.sums).and_then(|((x, y), (input, second))| {
            if cache && second > input {
                return None;
            }
            Some((safe(x, input)?, safe(y, second)?))
        });
        count(&mut a.qualifying, b.qualifying)?;
    }
    count(&mut a.missing_input, b.missing_input)?;
    count(&mut a.missing_second, b.missing_second)?;
    count(&mut a.missing_both, b.missing_both)?;
    count(&mut a.unavailable, b.unavailable)
}

pub(crate) fn merge(a: &mut Totals, b: &Totals) -> Result<(), Error> {
    count(&mut a.calls, b.calls)?;
    count(&mut a.combined_entries, b.combined_entries)?;
    count(&mut a.failed_placeholders, b.failed_placeholders)?;
    count(&mut a.free, b.free)?;
    count(&mut a.missing_time, b.missing_time)?;
    count(&mut a.missing_usage, b.missing_usage)?;
    count(&mut a.no_price, b.no_price)?;
    a.peak_input = a.peak_input.max(b.peak_input);
    cost(&mut a.recorded, &b.recorded)?;
    cost(&mut a.estimated, &b.estimated)?;
    cost(&mut a.api_equivalent, &b.api_equivalent)?;
    sample(&mut a.tokens, &b.tokens, false)?;
    sample(&mut a.cache, &b.cache, true)
}
