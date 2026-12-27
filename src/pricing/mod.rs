//! Subscription API-equivalent estimates do not count as billed costs. See "Cost assessment" in
//! docs/data-semantics.md.

mod calculate;
mod report;
mod table;
#[cfg(test)]
mod tests;

pub(crate) use calculate::TokenCounts;
use calculate::{cost, one_hour_cache_write_rate, Amount};
pub(crate) use report::summarize;
use std::sync::OnceLock;
pub(crate) use table::{Billing, PriceTable, StartBasis};
use table::{PricePeriod, Rates};

use crate::domain::{Harness, ReportedUsage};

const EMBEDDED: &str = include_str!("../../data/prices/prices.json");

pub(crate) fn embedded_digest() -> blake3::Hash {
    static DIGEST: OnceLock<blake3::Hash> = OnceLock::new();
    *DIGEST.get_or_init(|| blake3::hash(EMBEDDED.as_bytes()))
}

/// The generated table is checked by tests. A parse failure is a build defect.
pub(crate) fn embedded() -> &'static PriceTable {
    static TABLE: OnceLock<PriceTable> = OnceLock::new();
    TABLE.get_or_init(|| PriceTable::parse(EMBEDDED).expect("embedded price table is valid"))
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum CostKind {
    Recorded,
    Estimated,
    ApiEquivalent,
    Free,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum CostRule {
    RecordedCost,
    BillingModeTable,
    /// An OpenCode `openai` call recorded at $0 while a price was listed: OpenCode's
    /// ChatGPT-plan login removes prices, so this is treated as a subscription.
    OpencodeZeroWithListedPrice,
    PerTokenDefault,
    /// The attempt failed; its default-zero usage is not a measurement.
    FailedAttempt,
    MissingTime,
    NoPrice,
    MissingUsage,
}

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct RateUsed {
    pub provider: String,
    pub model: String,
    /// A lab's API rate used for a call on another provider (subscriptions only).
    pub lab_equivalent: bool,
    pub valid_from_ms: Option<i64>,
    pub basis: StartBasis,
    pub source: String,
}

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct CostAssessment {
    pub kind: CostKind,
    pub amount: Option<f64>,
    pub amount_high: Option<f64>,
    pub recorded_by_harness: Option<f64>,
    pub billing: Option<Billing>,
    pub rule: CostRule,
    pub rate: Option<RateUsed>,
}

impl CostAssessment {
    fn unknown(rule: CostRule, recorded: Option<f64>, billing: Option<Billing>) -> Self {
        Self {
            kind: CostKind::Unknown,
            amount: None,
            amount_high: None,
            recorded_by_harness: recorded,
            billing,
            rule,
            rate: None,
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub(crate) struct CallToPrice<'a> {
    pub harness: Harness,
    pub provider: Option<&'a str>,
    pub model: Option<&'a str>,
    pub at_ms: Option<i64>,
    pub usage: &'a ReportedUsage,
}

// Minimum difference between the bounds, as a fraction of the low end's magnitude.
const RANGE_THRESHOLD: f64 = 0.01;

/// Count reasoning exactly once. If its overlap with the output bucket is unknown, calculate bounds
/// using both interpretations.
pub(crate) fn token_counts(usage: &ReportedUsage) -> Option<TokenCounts> {
    let (output_low, output_high) = match usage.output {
        Some(output) => (output, output),
        None => {
            let recorded = usage.recorded_output?;
            (recorded, recorded.checked_add(usage.reasoning?)?)
        }
    };
    Some(TokenCounts {
        input: usage.input?,
        cache_read: usage.cache_read?,
        cache_write: usage.cache_write?,
        cache_write_1h: usage.cache_write_1h.unwrap_or(0),
        output_low,
        output_high,
    })
}

fn listed_price(period: Option<&PricePeriod>) -> Option<&Rates> {
    period.and_then(|period| period.rates.as_ref())
}

fn rate_used(provider: &str, model: &str, lab_equivalent: bool, period: &PricePeriod) -> RateUsed {
    RateUsed {
        provider: provider.to_owned(),
        model: model.to_owned(),
        lab_equivalent,
        valid_from_ms: period.start_ms,
        basis: period.basis,
        source: period.source.clone(),
    }
}

fn amounts(amount: Amount) -> (Option<f64>, Option<f64>) {
    let high =
        (amount.high - amount.low > amount.low.abs() * RANGE_THRESHOLD).then_some(amount.high);
    (Some(amount.low), high)
}

pub(crate) fn assess(table: &PriceTable, call: CallToPrice<'_>) -> CostAssessment {
    let usage = call.usage;
    let recorded = usage
        .cost
        .total
        .filter(|value| value.is_finite() && *value >= 0.0);
    if usage.placeholder.is_some() {
        return CostAssessment::unknown(CostRule::FailedAttempt, None, None);
    }
    let (Some(provider), Some(model)) = (call.provider, call.model) else {
        return CostAssessment::unknown(CostRule::NoPrice, recorded, None);
    };
    let Some(at_ms) = call.at_ms else {
        return CostAssessment::unknown(CostRule::MissingTime, recorded, None);
    };

    let mode = table.billing_mode(call.harness, provider, at_ms);
    let price_provider = mode
        .and_then(|mode| mode.price_provider.as_deref())
        .unwrap_or(provider);
    let listed = table.period_at(price_provider, model, at_ms);
    let listed_rates = listed_price(listed);

    let (billing, rule) = match mode {
        Some(mode) => (mode.billing, CostRule::BillingModeTable),
        None if call.harness == Harness::OpenCode
            && provider == "openai"
            && recorded == Some(0.0)
            && listed_rates.is_some_and(|rates| !rates.is_free()) =>
        {
            (Billing::Subscription, CostRule::OpencodeZeroWithListedPrice)
        }
        None => (Billing::PerToken, CostRule::PerTokenDefault),
    };

    if billing == Billing::PerToken {
        if let Some(value) = recorded.filter(|value| *value > 0.0) {
            return CostAssessment {
                kind: CostKind::Recorded,
                amount: Some(value),
                amount_high: None,
                recorded_by_harness: Some(value),
                billing: Some(billing),
                rule: CostRule::RecordedCost,
                rate: None,
            };
        }
        let (Some(period), Some(rates)) = (listed, listed_rates) else {
            return CostAssessment::unknown(CostRule::NoPrice, recorded, Some(billing));
        };
        let rate = rate_used(price_provider, model, false, period);
        if rates.is_free() {
            return CostAssessment {
                kind: CostKind::Free,
                amount: Some(0.0),
                amount_high: None,
                recorded_by_harness: recorded,
                billing: Some(billing),
                rule,
                rate: Some(rate),
            };
        }
        return priced(
            CostKind::Estimated,
            rates,
            rate,
            usage,
            recorded,
            billing,
            rule,
        );
    }

    // An entry without a separate lab model names the lab model itself, as with `openai-codex`.
    let (lab_provider, lab_model) = table
        .model(price_provider, model)
        .and_then(|prices| prices.lab_equivalent.clone())
        .unwrap_or_else(|| (price_provider.to_owned(), model.to_owned()));
    let lab_period = table.period_at(&lab_provider, &lab_model, at_ms);
    match (lab_period, listed_price(lab_period)) {
        (Some(period), Some(rates)) if !rates.is_free() => {
            let rate = rate_used(&lab_provider, &lab_model, lab_provider != provider, period);
            priced(
                CostKind::ApiEquivalent,
                rates,
                rate,
                usage,
                recorded,
                billing,
                rule,
            )
        }
        _ => CostAssessment::unknown(CostRule::NoPrice, recorded, Some(billing)),
    }
}

/// Rates for item allocation are US dollars per token. The whole-call amounts apply long-prompt
/// tiers.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(crate) struct InputPrice {
    pub input: f64,
    pub cache_read: f64,
    pub cache_write: f64,
    pub cache_write_1h: f64,
    pub prompt_cost: Option<f64>,
    pub output_cost: Option<f64>,
}

pub(crate) fn input_price(table: &PriceTable, call: CallToPrice<'_>) -> Option<InputPrice> {
    let (provider, model, at_ms) = (call.provider?, call.model?, call.at_ms?);
    let mode = table.billing_mode(call.harness, provider, at_ms);
    let price_provider = mode
        .and_then(|mode| mode.price_provider.as_deref())
        .unwrap_or(provider);
    let subscription = mode.is_some_and(|mode| mode.billing == Billing::Subscription);
    let (provider, model) = if subscription {
        table
            .model(price_provider, model)
            .and_then(|prices| prices.lab_equivalent.clone())
            .unwrap_or_else(|| (price_provider.to_owned(), model.to_owned()))
    } else {
        (price_provider.to_owned(), model.to_owned())
    };
    let rates = listed_price(table.period_at(&provider, &model, at_ms))?;
    let per_token = |rate: f64| rate / 1_000_000.0;
    let tokens = token_counts(call.usage);
    let prompt_cost = tokens
        .and_then(|tokens| {
            cost(
                rates,
                TokenCounts {
                    output_low: 0,
                    output_high: 0,
                    ..tokens
                },
            )
        })
        .map(|amount| amount.low);
    let output_cost = tokens
        .and_then(|tokens| cost(rates, tokens))
        .zip(prompt_cost)
        .map(|(whole, prompt)| (whole.low - prompt).max(0.0));
    Some(InputPrice {
        input: per_token(rates.input),
        cache_read: per_token(rates.cache_read.unwrap_or(rates.input)),
        cache_write: per_token(rates.cache_write.unwrap_or(rates.input)),
        cache_write_1h: per_token(one_hour_cache_write_rate(rates.input)),
        prompt_cost,
        output_cost,
    })
}

fn priced(
    kind: CostKind,
    rates: &Rates,
    rate: RateUsed,
    usage: &ReportedUsage,
    recorded: Option<f64>,
    billing: Billing,
    rule: CostRule,
) -> CostAssessment {
    let Some(amount) = token_counts(usage).and_then(|tokens| cost(rates, tokens)) else {
        return CostAssessment::unknown(CostRule::MissingUsage, recorded, Some(billing));
    };
    let (amount, amount_high) = amounts(amount);
    CostAssessment {
        kind,
        amount,
        amount_high,
        recorded_by_harness: recorded,
        billing: Some(billing),
        rule,
        rate: Some(rate),
    }
}
