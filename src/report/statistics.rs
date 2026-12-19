use super::{
    shared::report_turns,
    types::{optional_fraction, usd, SessionReport},
};
use crate::{api::Analysis, domain::TurnStatus};
use serde::Serialize;

#[derive(Debug, Clone, Default, Serialize)]
pub(crate) struct Distribution {
    count: usize,
    average: Option<f64>,
    median: Option<f64>,
    p90: Option<f64>,
}

fn distribution(values: &mut [f64]) -> Distribution {
    let count = values.len();
    if count == 0 {
        return Distribution::default();
    }
    values.sort_unstable_by(f64::total_cmp);
    Distribution {
        count,
        average: Some(values.iter().sum::<f64>() / count as f64),
        median: Some((values[(count - 1) / 2] + values[count / 2]) / 2.0),
        // Nearest rank: ceil(0.9 * count), converted to a zero-based index.
        p90: Some(values[count - count / 10 - 1]),
    }
}

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct UserTurnStats {
    calls: Distribution,
    cost_usd: Distribution,
    elapsed_ms: Distribution,
    estimated_times: usize,
    #[serde(skip)]
    pub(super) prices: Vec<f64>,
}

fn fully_priced_cost(calls: &[crate::api::ModelCall]) -> Option<f64> {
    let mut total = None;
    for call in calls {
        let cost = &call.cost_assessment;
        // As in pricing::summarize, failed attempts are placeholders, not free calls.
        if cost.classification_rule == "failedAttempt" {
            continue;
        }
        total = Some(total.unwrap_or(0.0) + cost.amount?);
    }
    total
}

pub(crate) fn user_turn_stats(analysis: &Analysis) -> UserTurnStats {
    let mut calls = Vec::new();
    let mut elapsed = Vec::new();
    let mut prices = Vec::new();
    let mut estimated_times = 0;
    for turn in report_turns(analysis)
        .into_iter()
        .filter(|turn| turn.starter == "user")
    {
        let group = &analysis.model_calls[turn.first_call - 1..turn.last_call];
        calls.push(group.len() as f64);
        if let Some(price) = fully_priced_cost(group) {
            prices.push(price);
        }
        if let Some((ms, estimated)) = turn
            .recorded
            .filter(|r| r.last_call == turn.last_call && r.status == Some(TurnStatus::Completed))
            .and_then(|r| Some((r.duration_ms?, r.duration_estimated)))
        {
            elapsed.push(ms as f64);
            estimated_times += usize::from(estimated);
        }
    }
    UserTurnStats {
        calls: distribution(&mut calls),
        cost_usd: distribution(&mut prices),
        elapsed_ms: distribution(&mut elapsed),
        estimated_times,
        prices,
    }
}

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Concentration {
    pub user_turns: usize,
    pub fully_priced_turns: usize,
    pub top_turns: usize,
    #[serde(serialize_with = "usd")]
    pub top_usd: Option<f64>,
    #[serde(serialize_with = "usd")]
    pub fully_priced_usd: Option<f64>,
    #[serde(serialize_with = "optional_fraction")]
    pub share: Option<f64>,
}

pub(super) fn concentration(sessions: &[SessionReport]) -> Concentration {
    // A parent agent's instructions can look like a user prompt in a child session.
    let mut user_turns = 0;
    let mut prices = Vec::new();
    for session in sessions.iter().filter(|s| s.parent.is_none()) {
        user_turns += session.user_turns;
        prices.extend_from_slice(&session.user_turn_prices);
    }
    prices.sort_unstable_by(|a, b| b.total_cmp(a));
    let n = prices.len();
    let top_turns = n.div_ceil(10);
    let top: f64 = prices[..top_turns].iter().sum();
    let total: f64 = prices.iter().sum();
    Concentration {
        user_turns,
        fully_priced_turns: n,
        top_turns,
        top_usd: (n > 0).then_some(top),
        fully_priced_usd: (n > 0).then_some(total),
        share: (n >= 10 && total > 0.0).then(|| top / total),
    }
}

#[derive(Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct SubagentCost {
    pub child_sessions: usize,
    #[serde(serialize_with = "usd")]
    pub child_usd: Option<f64>,
    #[serde(serialize_with = "usd")]
    pub total_usd: Option<f64>,
    pub child_unknown_calls: usize,
    pub unknown_calls: usize,
    pub failed_attempt_calls: usize,
    #[serde(serialize_with = "optional_fraction")]
    pub share: Option<f64>,
}

pub(super) fn subagent_cost(sessions: &[SessionReport]) -> SubagentCost {
    let mut result = SubagentCost::default();
    // Parent references identify subagents, not forks. Session costs exclude descendants.
    for session in sessions {
        let child = session.parent.is_some();
        result.child_sessions += usize::from(child);
        result.unknown_calls += session.cost.unknown_calls;
        result.failed_attempt_calls += session.failed_attempt_calls;
        if child {
            result.child_unknown_calls += session.cost.unknown_calls;
        }
        for price in [session.cost.billed, session.cost.api_equivalent]
            .into_iter()
            .flatten()
        {
            *result.total_usd.get_or_insert(0.0) += price.low;
            if child {
                *result.child_usd.get_or_insert(0.0) += price.low;
            }
        }
    }
    if result.child_sessions == 0 {
        result.child_usd = Some(0.0);
    }
    result.share = result
        .total_usd
        .filter(|total| *total > 0.0)
        .and_then(|total| result.child_usd.map(|child| child / total));
    result
}

#[test]
fn distributions_use_middle_pair_and_nearest_rank() {
    assert_eq!(distribution(&mut []).average, None);
    let odd = distribution(&mut [9., 1., 2.]);
    assert_eq!(
        (odd.average, odd.median, odd.p90),
        (Some(4.), Some(2.), Some(9.))
    );
    let even = distribution(&mut [10., 9., 8., 7., 6., 5., 4., 3., 2., 1.]);
    assert_eq!((even.median, even.p90), (Some(5.5), Some(9.)));
}
