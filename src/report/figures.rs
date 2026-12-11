//! Compact session accounting, using the same dated prices as item costs.
use super::{
    build::ItemCost,
    shared::pause_ms,
    types::{ContextBand, RewriteTotal, SessionReport, StarterTotal, TokenTotals, TurnSummary},
};
use crate::{api::Analysis, domain::NormalizedSession, pricing::InputPrice};
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashSet};

fn add(total: &mut Option<f64>, value: Option<f64>) {
    if let Some(value) = value {
        *total = Some(total.unwrap_or(0.0) + value);
    }
}
pub(super) fn rounded(value: Option<f64>) -> Option<f64> {
    value.map(|v| (v * 10_000.0).round() / 10_000.0)
}
fn empty_bands() -> Vec<ContextBand> {
    ["<50K", "50–100K", "100–200K", "200–400K", ">=400K"]
        .into_iter()
        .map(|prompt| ContextBand {
            prompt,
            ..Default::default()
        })
        .collect()
}
pub(super) fn bands(analysis: &Analysis) -> Vec<ContextBand> {
    let mut bands = empty_bands();
    for call in &analysis.model_calls {
        if let Some(prompt) = call.reported_prompt_tokens {
            let index =
                [50_000, 100_000, 200_000, 400_000].partition_point(|limit| prompt >= *limit);
            bands[index].calls += 1;
            add(&mut bands[index].usd, call.cost_assessment.amount);
        }
    }
    bands
}
pub(super) fn sum_bands(sessions: &[SessionReport]) -> Vec<ContextBand> {
    let mut result = empty_bands();
    for session in sessions {
        for (total, band) in result.iter_mut().zip(&session.cost_by_context_size) {
            total.calls += band.calls;
            add(&mut total.usd, band.usd);
        }
    }
    result
}
pub(super) fn rewrites(
    analysis: &Analysis,
    compaction_calls: &HashSet<usize>,
    lifetime: i64,
) -> RewriteTotal {
    let mut result = RewriteTotal::default();
    for pair in analysis.model_calls.windows(2) {
        let (previous, call) = (&pair[0], &pair[1]);
        if compaction_calls.contains(&call.index) {
            continue;
        }
        let (Some(prompt), Some(written)) = (call.reported_prompt_tokens, call.usage.cache_write)
        else {
            continue;
        };
        if prompt < 20_000 || written < prompt.div_ceil(2) {
            continue;
        }
        let pause = pause_ms(previous, call);
        result.calls += 1;
        result.after_expiry += usize::from(pause.is_some_and(|p| p > lifetime));
        add(&mut result.usd, call.cost_assessment.amount);
        result.largest.push(json!({"call": call.index, "tokens": written, "usd": rounded(call.cost_assessment.amount), "breakSeconds": pause.map(|ms| ms / 1000)}));
    }
    result
        .largest
        .sort_by_key(|v| std::cmp::Reverse(v["tokens"].as_u64()));
    result.largest.truncate(5);
    result
}
pub(super) fn sum_rewrites(sessions: &[SessionReport]) -> RewriteTotal {
    let mut result = RewriteTotal::default();
    for session in sessions {
        result.calls += session.cache_rewrites.calls;
        result.after_expiry += session.cache_rewrites.after_expiry;
        add(&mut result.usd, session.cache_rewrites.usd);
    }
    result
}
pub(super) fn input(
    analysis: &Analysis,
    normalized: &NormalizedSession,
    prices: &[Option<InputPrice>],
    totals: &TokenTotals,
) -> Value {
    let mut dollars = [None; 4];
    let mut uncached = Vec::new();
    for ((call, source), price) in analysis
        .model_calls
        .iter()
        .zip(&normalized.model_calls)
        .zip(prices)
    {
        let u = &source.reported_usage;
        if let Some(n) = u.input {
            uncached.push(n);
        }
        let recorded = [
            u.cost.input,
            u.cost.cache_read,
            u.cost.cache_write,
            u.cost.output,
        ];
        let estimated = price
            .map(|p| {
                let raw = [
                    u.input.map(|n| n as f64 * p.input),
                    u.cache_read.map(|n| n as f64 * p.cache_read),
                    u.cache_write.map(|n| n as f64 * p.cache_write),
                    p.output_cost,
                ];
                // Preserve long-context and cache-lifetime pricing in the prompt total.
                let sum: f64 = raw[..3].iter().flatten().sum();
                let scale = p
                    .prompt_cost
                    .filter(|_| sum > 0.0)
                    .map_or(1.0, |cost| cost / sum);
                [
                    raw[0].map(|v| v * scale),
                    raw[1].map(|v| v * scale),
                    raw[2].map(|v| v * scale),
                    raw[3],
                ]
            })
            .unwrap_or([None; 4]);
        let complete_recorded = recorded.iter().all(Option::is_some);
        let mut amounts = if complete_recorded {
            recorded
        } else {
            estimated
        };
        let sum: f64 = amounts.iter().flatten().sum();
        if let Some(total) = call
            .cost_assessment
            .amount
            .filter(|_| sum > 0.0 && !complete_recorded)
        {
            for amount in amounts.iter_mut().flatten() {
                *amount *= total / sum;
            }
        }
        for (total, amount) in dollars.iter_mut().zip(amounts) {
            add(total, amount);
        }
    }
    uncached.sort_unstable();
    let median = if uncached.is_empty() {
        None
    } else {
        let lower = uncached[(uncached.len() - 1) / 2];
        let upper = uncached[uncached.len() / 2];
        Some(lower + (upper - lower) / 2)
    };
    let mut result = json!({"medianUncached": median, "largestUncached": uncached.last()});
    for ((name, tokens), usd) in [
        ("uncached", totals.fresh_input),
        ("cacheRead", totals.cache_read),
        ("cacheWrite", totals.cache_write),
        ("output", totals.output),
    ]
    .into_iter()
    .zip(dollars)
    {
        result[name] = json!({"tokens": tokens, "usd": rounded(usd)});
    }
    result
}
pub(super) fn items(analysis: &Analysis, costs: &[ItemCost]) -> Vec<Value> {
    let mut items: Vec<_> = analysis.context_items.iter().zip(costs).collect();
    items.sort_by(|a, b| {
        b.1.cost
            .usd
            .partial_cmp(&a.1.cost.usd)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    items.into_iter().take(10).map(|(item,cost)| json!({"id": item.id, "kind": item.kind, "label": item.label.chars().take(80).collect::<String>(), "tokens": cost.tokens, "calls": cost.present_calls, "firstCall": cost.first_call, "usd": rounded(cost.cost.usd)})).collect()
}

pub(super) fn turns(
    mut turns: Vec<TurnSummary>,
) -> (BTreeMap<String, StarterTotal>, Vec<TurnSummary>) {
    let mut totals = BTreeMap::<String, StarterTotal>::new();
    for turn in &turns {
        let total = totals.entry(turn.starter.clone()).or_default();
        total.turns += 1;
        total.calls += turn.last_call - turn.first_call + 1;
        add(&mut total.usd, turn.usd);
    }
    turns.sort_by(|a, b| {
        b.usd
            .partial_cmp(&a.usd)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    turns.truncate(3);
    for turn in &mut turns {
        turn.usd = rounded(turn.usd);
    }
    (totals, turns)
}

pub(super) fn sum_turns(
    sessions: &[SessionReport],
) -> std::collections::BTreeMap<String, super::types::StarterTotal> {
    let mut result = std::collections::BTreeMap::<String, super::types::StarterTotal>::new();
    for session in sessions {
        for (starter, total) in &session.turns_by_starter {
            let sum = result.entry(starter.clone()).or_default();
            sum.turns += total.turns;
            sum.calls += total.calls;
            add(&mut sum.usd, total.usd);
        }
    }
    result
}
