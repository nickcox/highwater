use crate::{
    api::{
        CacheRatioChangeMagnitude, CacheRatioDirection, CacheRatioDiscontinuity, CacheWriteStatus,
        CallEconomics, EconomicsCompleteness, EconomicsCostBasis, EconomicsSummary,
    },
    domain::{
        CostBasis, Harness, ModelTarget, NormalizedModelCall, ReportedCost, ReportedUsage,
        MAX_SAFE_JSON_INTEGER,
    },
};
use std::collections::BTreeSet;

const COST_SUM_TOLERANCE_USD: f64 = 1.0e-9;
const CACHE_RATIO_CHANGE_THRESHOLD: f64 = 0.25;
const CACHE_RATIO_LARGE_THRESHOLD: f64 = 0.50;
const CACHE_RATIO_CHANGE_METHOD: &str = "adjacent-cache-read-share-v1";
const MIN_CACHE_RATIO_PROMPT_TOKENS: u64 = 1_000;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Policy {
    AnthropicMessages,
    OpenAiCompletions,
    OpenAiResponses,
    OpenAiCodexResponses,
    GithubCopilotResponses,
    /// VS Code Copilot's Claude traces separate cache reads and writes from uncached input, as
    /// Anthropic does.
    GithubCopilotMessages,
}

impl From<CostBasis> for EconomicsCostBasis {
    fn from(value: CostBasis) -> Self {
        match value {
            CostBasis::PiModelRates => Self::PiModelRates,
            CostBasis::SourceModelRates => Self::SourceModelRates,
            CostBasis::ProviderReported => Self::ProviderReported,
            CostBasis::Unknown => Self::Unknown,
        }
    }
}

impl Policy {
    fn identify(target: &ModelTarget) -> Option<Self> {
        match (target.provider.as_deref(), target.api.as_deref()) {
            (Some("anthropic"), Some("anthropic-messages")) => Some(Self::AnthropicMessages),
            (Some("openai"), Some("openai-completions")) => Some(Self::OpenAiCompletions),
            (Some("openai"), Some("openai-responses")) => Some(Self::OpenAiResponses),
            (Some("openai-codex"), Some("openai-codex-responses")) => {
                Some(Self::OpenAiCodexResponses)
            }
            (Some("github-copilot"), Some("openai-responses")) => {
                Some(Self::GithubCopilotResponses)
            }
            _ => None,
        }
    }

    fn usage_only(target: &ModelTarget) -> Option<Self> {
        match (target.provider.as_deref(), target.api.as_deref()) {
            (Some("github-copilot"), Some("anthropic-messages")) => {
                Some(Self::GithubCopilotMessages)
            }
            _ => Self::identify(target),
        }
    }

    fn id(self) -> &'static str {
        match self {
            Self::AnthropicMessages => "anthropic-messages-cache-v1",
            Self::OpenAiCompletions => "openai-completions-cache-v1",
            Self::OpenAiResponses => "openai-responses-cache-read-v1",
            Self::OpenAiCodexResponses => "openai-codex-responses-cache-read-v1",
            Self::GithubCopilotResponses => "github-copilot-responses-cache-v1",
            Self::GithubCopilotMessages => "github-copilot-messages-cache-v1",
        }
    }

    fn cache_write_status(self) -> CacheWriteStatus {
        match self {
            Self::AnthropicMessages
            | Self::GithubCopilotResponses
            | Self::GithubCopilotMessages => CacheWriteStatus::Reported,
            Self::OpenAiCompletions => CacheWriteStatus::NotReported,
            Self::OpenAiResponses | Self::OpenAiCodexResponses => CacheWriteStatus::NotRetainedByPi,
        }
    }

    fn prompt_fields(self, usage: &ReportedUsage) -> [Option<u64>; 3] {
        match self {
            Self::AnthropicMessages
            | Self::GithubCopilotResponses
            | Self::GithubCopilotMessages => [usage.input, usage.cache_read, usage.cache_write],
            Self::OpenAiCompletions | Self::OpenAiResponses | Self::OpenAiCodexResponses => {
                [usage.input, usage.cache_read, None]
            }
        }
    }

    fn prompt_field_count(self) -> usize {
        match self {
            Self::AnthropicMessages
            | Self::GithubCopilotResponses
            | Self::GithubCopilotMessages => 3,
            Self::OpenAiCompletions | Self::OpenAiResponses | Self::OpenAiCodexResponses => 2,
        }
    }

    fn cost_fields(self, cost: &ReportedCost) -> [Option<f64>; 5] {
        match self {
            Self::AnthropicMessages
            | Self::GithubCopilotResponses
            | Self::GithubCopilotMessages => [
                cost.input,
                cost.output,
                cost.cache_read,
                cost.cache_write,
                cost.total,
            ],
            Self::OpenAiCompletions | Self::OpenAiResponses | Self::OpenAiCodexResponses => {
                [cost.input, cost.output, cost.cache_read, cost.total, None]
            }
        }
    }

    fn cost_field_count(self) -> usize {
        match self {
            Self::AnthropicMessages
            | Self::GithubCopilotResponses
            | Self::GithubCopilotMessages => 5,
            Self::OpenAiCompletions | Self::OpenAiResponses | Self::OpenAiCodexResponses => 4,
        }
    }

    fn prompt_cost_fields(self, cost: &ReportedCost) -> Option<[f64; 3]> {
        match self {
            Self::AnthropicMessages
            | Self::GithubCopilotResponses
            | Self::GithubCopilotMessages => {
                Some([cost.input?, cost.cache_read?, cost.cache_write?])
            }
            Self::OpenAiCompletions => Some([cost.input?, cost.cache_read?, 0.0]),
            Self::OpenAiResponses | Self::OpenAiCodexResponses => None,
        }
    }
}

#[cfg(test)]
pub(crate) fn derive(calls: &[NormalizedModelCall]) -> (Vec<CallEconomics>, EconomicsSummary) {
    derive_with_cost_basis(calls, CostBasis::PiModelRates, CachePrompt::Policy)
}

pub(super) enum CachePrompt {
    Policy,
    Pi,
    OpenCodeRecorded,
    Inclusive,
}

pub(super) fn derive_with_cost_basis(
    calls: &[NormalizedModelCall],
    cost_basis: CostBasis,
    cache_prompt: CachePrompt,
) -> (Vec<CallEconomics>, EconomicsSummary) {
    derive_calls(calls, cost_basis, cache_prompt, |call| {
        if cost_basis == CostBasis::PiModelRates {
            derive_call(call)
        } else {
            let mut unsupported = CallEconomics::unsupported();
            unsupported
                .explanation_codes
                .push("unsupportedDerivedEconomicsCostBasis".into());
            unsupported
        }
    })
}

/// The audited provider/API policies still decide which buckets make up the prompt.
/// Leave out the cost interpretation because it assumes Pi's rates, even if the reader
/// supplies cost components, as Copilot app and CLI do.
pub(crate) fn derive_usage_only(
    calls: &[NormalizedModelCall],
    source: Harness,
) -> (Vec<CallEconomics>, EconomicsSummary) {
    let prompt = CachePrompt::for_harness(source);
    derive_calls(calls, CostBasis::Unknown, prompt, |call| {
        let mut derived = derive_with(call, Policy::usage_only(&call.target));
        if derived.policy_id.is_none() {
            return derived;
        }
        derived.cost_completeness = EconomicsCompleteness::Missing;
        derived.pi_prompt_cost = None;
        derived.explanation_codes.retain(|code| {
            !matches!(
                code.as_str(),
                "cacheWriteTtlNotRetained"
                    | "piCostComponentsIncomplete"
                    | "piCostMissing"
                    | "piCostTotalDiffersFromComponents"
                    | "piModelRateCostBasis"
            )
        });
        derived
    })
}

// Pi 1.10.0's built-in Completions adapter subtracts both cache buckets from input.
// Compaction calls inherit a target, so their adapter is unknown.
fn pi_completions_prompt(call: &NormalizedModelCall) -> Option<u64> {
    if !super::reached_a_model(call)
        || call.stop_reason.as_deref() == Some("compaction-call")
        || !matches!(
            call.target.provider.as_deref(),
            Some("openrouter" | "github-copilot")
        )
        || call.target.api.as_deref() != Some("openai-completions")
    {
        return None;
    }
    let usage = &call.reported_usage;
    let writes = usage.cache_write?;
    let prompt = usage.prompt().total()?;
    if usage.cache_write_1h.is_some_and(|hour| hour > writes) {
        return None;
    }
    // Output includes reasoning. Without output, reasoning still gives a lower bound.
    let reasoning = usage.reasoning.unwrap_or(0);
    let output = usage.output.unwrap_or(reasoning);
    let minimum = checked_safe_add(Some(prompt), output)?;
    if reasoning > output
        || usage.total_tokens.is_some_and(|total| {
            total > MAX_SAFE_JSON_INTEGER
                || total < minimum
                || (usage.output.is_some() && total != minimum)
        })
    {
        return None;
    }
    Some(prompt)
}

impl CachePrompt {
    pub(super) fn for_harness(source: Harness) -> Self {
        match source {
            Harness::Codex | Harness::Copilot | Harness::VsCodeCopilot => Self::Inclusive,
            Harness::Pi => Self::Pi,
            Harness::OpenCode => Self::OpenCodeRecorded,
            _ => Self::Policy,
        }
    }

    fn input(&self, call: &NormalizedModelCall, policy_input: Option<u64>) -> Option<u64> {
        match self {
            Self::Inclusive if super::reached_a_model(call) => {
                call.reported_usage.cache_share_input
            }
            Self::OpenCodeRecorded if super::reached_a_model(call) => {
                call.reported_usage.prompt().total()
            }
            Self::Policy => policy_input,
            Self::Pi => policy_input.or_else(|| pi_completions_prompt(call)),
            _ => None,
        }
    }
}

/// Session summary denominator without constructing per-call economics or explanations.
pub(crate) fn cache_input(call: &NormalizedModelCall, source: Harness) -> Option<u64> {
    let prompt = CachePrompt::for_harness(source);
    let policy = match prompt {
        CachePrompt::Policy => Policy::usage_only(&call.target),
        CachePrompt::Pi => Policy::identify(&call.target),
        _ => None,
    };
    let policy_input = policy
        .and_then(|policy| policy_usage(policy, &call.reported_usage))
        .and_then(|(input, _)| input);
    prompt.input(call, policy_input)
}

fn derive_calls(
    calls: &[NormalizedModelCall],
    cost_basis: CostBasis,
    cache_prompt: CachePrompt,
    derive: impl Fn(&NormalizedModelCall) -> CallEconomics,
) -> (Vec<CallEconomics>, EconomicsSummary) {
    let mut derived_calls = Vec::with_capacity(calls.len());
    let mut summary = EconomicsSummary {
        cost_basis: cost_basis.into(),
        ..EconomicsSummary::default()
    };
    let mut policy_ids = BTreeSet::new();
    let mut prompt_sum = Some(0_u64);
    let mut read_sum = Some(0_u64);

    for call in calls {
        let mut derived = derive(call);
        count_status(&mut summary.usage_completeness, derived.usage_completeness);
        count_status(&mut summary.cost_completeness, derived.cost_completeness);

        if let Some(policy_id) = derived.policy_id.as_deref() {
            policy_ids.insert(policy_id.to_owned());
        }

        let prompt = cache_prompt.input(call, derived.prompt_tokens);
        // Codex, Copilot app and CLI, and VS Code Copilot can default missing reads to zero.
        // Require explicit counters for the same prompt as the per-call ratio.
        derived.cache_read_measured = derived.cache_read_ratio.is_some()
            && prompt == derived.prompt_tokens
            && super::reached_a_model(call);
        if let (Some(prompt), Some(read)) = (prompt, call.reported_usage.cache_read) {
            summary.cache_read_eligible_calls += 1;
            prompt_sum = checked_safe_add(prompt_sum, prompt);
            read_sum = checked_safe_add(read_sum, read);
        }

        derived_calls.push(derived);
    }

    add_cache_ratio_discontinuities(calls, &mut derived_calls);
    summary.supported_policy_ids = policy_ids.into_iter().collect();
    if summary.cache_read_eligible_calls == 0 {
        prompt_sum = None;
        read_sum = None;
    } else if prompt_sum.is_none() || read_sum.is_none() {
        prompt_sum = None;
        read_sum = None;
        summary
            .explanation_codes
            .push("cacheReadAggregateOutOfRange".into());
    }
    summary.cache_read_prompt_tokens = prompt_sum;
    summary.cache_read_tokens = read_sum;
    summary.cache_read_ratio = match (prompt_sum, read_sum) {
        (Some(prompt), Some(read)) => ratio(read, prompt),
        _ => None,
    };
    if summary.usage_completeness.partial > 0 {
        summary
            .explanation_codes
            .push("partialUsageCoverage".into());
    }
    if summary.usage_completeness.unsupported > 0 {
        summary
            .explanation_codes
            .push("unsupportedEconomicsPolicy".into());
    }
    if summary.cost_completeness.partial > 0 {
        summary
            .explanation_codes
            .push("partialPiCostCoverage".into());
    }
    if !calls.is_empty() {
        summary.explanation_codes.push(
            match cost_basis {
                CostBasis::PiModelRates => "piModelRateCostBasis",
                CostBasis::SourceModelRates => "sourceModelRateCostBasis",
                CostBasis::ProviderReported => "providerReportedCostBasis",
                CostBasis::Unknown => "unknownCostBasis",
            }
            .into(),
        );
    }
    for call in &mut derived_calls {
        call.explanation_codes.sort();
        call.explanation_codes.dedup();
    }
    summary.explanation_codes.sort();
    summary.explanation_codes.dedup();

    (derived_calls, summary)
}

fn derive_call(call: &NormalizedModelCall) -> CallEconomics {
    derive_with(call, Policy::identify(&call.target))
}

fn policy_usage(
    policy: Policy,
    usage: &ReportedUsage,
) -> Option<(Option<u64>, EconomicsCompleteness)> {
    if matches!(
        policy,
        Policy::OpenAiCompletions | Policy::OpenAiResponses | Policy::OpenAiCodexResponses
    ) && usage.cache_write.is_some_and(|write| write > 0)
    {
        return None;
    }
    let prompt_fields = policy.prompt_fields(usage);
    let prompt_known = prompt_fields[..policy.prompt_field_count()]
        .iter()
        .filter(|value| value.is_some())
        .count();
    Some(match prompt_known {
        0 => (None, EconomicsCompleteness::Missing),
        known if known < policy.prompt_field_count() => (None, EconomicsCompleteness::Partial),
        _ => match checked_sum_u64(
            prompt_fields[..policy.prompt_field_count()]
                .iter()
                .flatten()
                .copied(),
        ) {
            Some(prompt_tokens) if prompt_tokens <= MAX_SAFE_JSON_INTEGER => {
                (Some(prompt_tokens), EconomicsCompleteness::Complete)
            }
            _ => (None, EconomicsCompleteness::Partial),
        },
    })
}

fn derive_with(call: &NormalizedModelCall, policy: Option<Policy>) -> CallEconomics {
    let Some(policy) = policy else {
        return CallEconomics::unsupported();
    };
    let usage = &call.reported_usage;
    let Some((prompt_tokens, usage_completeness)) = policy_usage(policy, usage) else {
        let mut unsupported = CallEconomics::unsupported();
        unsupported
            .explanation_codes
            .push("unexpectedCacheWriteBucket".into());
        return unsupported;
    };
    let mut explanation_codes = Vec::new();
    if usage_completeness == EconomicsCompleteness::Partial {
        explanation_codes.push("providerUsageIncomplete".into());
    } else if usage_completeness == EconomicsCompleteness::Missing {
        explanation_codes.push("providerUsageMissing".into());
    }

    let cache_write_status = policy.cache_write_status();
    match cache_write_status {
        CacheWriteStatus::Reported => {}
        CacheWriteStatus::NotReported => {
            explanation_codes.push("cacheWriteNotReported".into());
        }
        CacheWriteStatus::NotRetainedByPi => {
            explanation_codes.push("cacheWriteNotRetainedByPi".into());
        }
        CacheWriteStatus::Unsupported => unreachable!("identified policies are supported"),
    }

    let cache_read_ratio = if usage_completeness == EconomicsCompleteness::Complete {
        usage
            .cache_read
            .zip(prompt_tokens)
            .and_then(|(read, prompt)| ratio(read, prompt))
    } else {
        None
    };
    let cache_write_ratio = if matches!(
        policy,
        Policy::AnthropicMessages | Policy::GithubCopilotResponses | Policy::GithubCopilotMessages
    ) && usage_completeness == EconomicsCompleteness::Complete
    {
        usage
            .cache_write
            .zip(prompt_tokens)
            .and_then(|(write, prompt)| ratio(write, prompt))
    } else {
        None
    };
    let fresh_ratio = if matches!(
        policy,
        Policy::AnthropicMessages
            | Policy::OpenAiCompletions
            | Policy::GithubCopilotResponses
            | Policy::GithubCopilotMessages
    ) && usage_completeness == EconomicsCompleteness::Complete
    {
        usage
            .input
            .zip(prompt_tokens)
            .and_then(|(input, prompt)| ratio(input, prompt))
    } else {
        None
    };

    let mut cost_completeness = cost_completeness(policy, &usage.cost);
    if policy == Policy::AnthropicMessages
        && (usage.cache_write.is_some_and(|write| write > 0)
            || usage.cache_write_1h.is_some_and(|write| write > 0))
    {
        cost_completeness = EconomicsCompleteness::Partial;
        explanation_codes.push("cacheWriteTtlNotRetained".into());
    }
    if matches!(
        policy,
        Policy::OpenAiResponses | Policy::OpenAiCodexResponses
    ) && cost_completeness != EconomicsCompleteness::Missing
    {
        cost_completeness = EconomicsCompleteness::Partial;
    }
    if cost_completeness == EconomicsCompleteness::Partial {
        explanation_codes.push("piCostComponentsIncomplete".into());
    }
    if cost_completeness == EconomicsCompleteness::Missing {
        explanation_codes.push("piCostMissing".into());
    }

    if has_cost_total_mismatch(&usage.cost) {
        explanation_codes.push("piCostTotalDiffersFromComponents".into());
    }
    if !matches!(cost_completeness, EconomicsCompleteness::Missing) {
        explanation_codes.push("piModelRateCostBasis".into());
    }

    let pi_prompt_cost = if cost_completeness == EconomicsCompleteness::Complete
        && usage_completeness == EconomicsCompleteness::Complete
    {
        policy
            .prompt_cost_fields(&usage.cost)
            .and_then(checked_sum_f64)
    } else {
        None
    };

    CallEconomics {
        policy_id: Some(policy.id().into()),
        usage_completeness,
        cost_completeness,
        cache_write_status,
        prompt_tokens,
        cache_read_measured: false,
        cache_read_ratio,
        cache_write_ratio,
        fresh_ratio,
        pi_prompt_cost,
        cache_ratio_discontinuity: None,
        explanation_codes,
    }
}

fn add_cache_ratio_discontinuities(
    calls: &[NormalizedModelCall],
    derived_calls: &mut [CallEconomics],
) {
    for (position, adjacent_calls) in calls.windows(2).enumerate() {
        let [previous, current] = adjacent_calls else {
            continue;
        };
        let previous_economics = &derived_calls[position];
        let current_economics = &derived_calls[position + 1];
        if !is_eligible_discontinuity_pair(previous, current, previous_economics, current_economics)
        {
            continue;
        }

        let (Some(previous_ratio), Some(current_ratio)) = (
            previous_economics.cache_read_ratio,
            current_economics.cache_read_ratio,
        ) else {
            continue;
        };
        let signed_delta = current_ratio - previous_ratio;
        let delta = signed_delta.abs();
        if delta < CACHE_RATIO_CHANGE_THRESHOLD {
            continue;
        }
        let (Some(previous_prompt_tokens), Some(current_prompt_tokens)) = (
            previous_economics.prompt_tokens,
            current_economics.prompt_tokens,
        ) else {
            continue;
        };

        derived_calls[position + 1].cache_ratio_discontinuity = Some(CacheRatioDiscontinuity {
            previous_call_index: previous.index,
            direction: if signed_delta.is_sign_negative() {
                CacheRatioDirection::Drop
            } else {
                CacheRatioDirection::Rise
            },
            previous_ratio,
            current_ratio,
            delta,
            magnitude: if delta >= CACHE_RATIO_LARGE_THRESHOLD {
                CacheRatioChangeMagnitude::Large
            } else {
                CacheRatioChangeMagnitude::Notable
            },
            method: CACHE_RATIO_CHANGE_METHOD,
            previous_prompt_tokens,
            current_prompt_tokens,
            compaction_before: current.compaction_before.clone(),
        });
    }
}

fn is_eligible_discontinuity_pair(
    previous: &NormalizedModelCall,
    current: &NormalizedModelCall,
    previous_economics: &CallEconomics,
    current_economics: &CallEconomics,
) -> bool {
    previous.index.checked_add(1) == Some(current.index)
        && previous.target.provider == current.target.provider
        && previous.target.model == current.target.model
        && previous.target.api == current.target.api
        && previous_economics.policy_id.is_some()
        && previous_economics.policy_id == current_economics.policy_id
        && previous_economics.usage_completeness == EconomicsCompleteness::Complete
        && current_economics.usage_completeness == EconomicsCompleteness::Complete
        && previous_economics.cache_read_ratio.is_some()
        && current_economics.cache_read_ratio.is_some()
        && previous_economics
            .prompt_tokens
            .is_some_and(|tokens| tokens >= MIN_CACHE_RATIO_PROMPT_TOKENS)
        && current_economics
            .prompt_tokens
            .is_some_and(|tokens| tokens >= MIN_CACHE_RATIO_PROMPT_TOKENS)
}

fn cost_completeness(policy: Policy, cost: &ReportedCost) -> EconomicsCompleteness {
    let fields = policy.cost_fields(cost);
    let field_count = policy.cost_field_count();
    let known = fields[..field_count]
        .iter()
        .filter(|value| value.is_some())
        .count();
    if known == 0 {
        return EconomicsCompleteness::Missing;
    }
    if known < field_count
        || fields[..field_count]
            .iter()
            .flatten()
            .any(|value| !value.is_finite() || *value < 0.0)
    {
        EconomicsCompleteness::Partial
    } else {
        EconomicsCompleteness::Complete
    }
}

fn has_cost_total_mismatch(cost: &ReportedCost) -> bool {
    let (Some(input), Some(output), Some(cache_read), Some(cache_write)) =
        (cost.input, cost.output, cost.cache_read, cost.cache_write)
    else {
        return false;
    };
    let values = [input, output, cache_read, cache_write];
    let Some(total) = cost
        .total
        .filter(|value| value.is_finite() && *value >= 0.0)
    else {
        return false;
    };
    if values
        .iter()
        .any(|value| !value.is_finite() || *value < 0.0)
    {
        return false;
    }
    let Some(sum) = checked_sum_f64(values) else {
        return true;
    };
    (sum - total).abs() > COST_SUM_TOLERANCE_USD
}

fn checked_safe_add(total: Option<u64>, value: u64) -> Option<u64> {
    total?
        .checked_add(value)
        .filter(|value| *value <= MAX_SAFE_JSON_INTEGER)
}

fn checked_sum_u64(values: impl IntoIterator<Item = u64>) -> Option<u64> {
    values.into_iter().try_fold(0_u64, |sum, value| {
        sum.checked_add(value)
            .filter(|value| *value <= MAX_SAFE_JSON_INTEGER)
    })
}

fn checked_sum_f64(values: impl IntoIterator<Item = f64>) -> Option<f64> {
    values.into_iter().try_fold(0.0_f64, |sum, value| {
        if !value.is_finite() || value < 0.0 {
            return None;
        }
        let total = sum + value;
        total.is_finite().then_some(total)
    })
}

fn ratio(numerator: u64, denominator: u64) -> Option<f64> {
    if denominator == 0
        || numerator > denominator
        || denominator > MAX_SAFE_JSON_INTEGER
        || numerator > MAX_SAFE_JSON_INTEGER
    {
        return None;
    }
    // The public metric is a bounded proportion; conversion can lose token precision above 2^53.
    let value = numerator as f64 / denominator as f64;
    (value.is_finite() && (0.0..=1.0).contains(&value)).then_some(value)
}

fn count_status(counts: &mut crate::api::EconomicsStatusCounts, status: EconomicsCompleteness) {
    match status {
        EconomicsCompleteness::Complete => counts.complete += 1,
        EconomicsCompleteness::Partial => counts.partial += 1,
        EconomicsCompleteness::Missing => counts.missing += 1,
        EconomicsCompleteness::Unsupported => counts.unsupported += 1,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pi;
    use std::io::Cursor;

    fn fixture_calls() -> Vec<NormalizedModelCall> {
        let fixture = include_str!("../../fixtures/pi/economics-policies.jsonl");
        let session =
            pi::parse(&mut Cursor::new(fixture)).expect("economics policy fixture parses");
        session.model_calls
    }

    #[test]
    fn copilot_responses_preserves_three_buckets_and_qualified_model_rate_costs() {
        let calls = pi::parse(&mut Cursor::new(include_str!(
            "../../fixtures/pi/copilot-economics.jsonl"
        )))
        .unwrap()
        .model_calls;
        let (derived, summary) = derive(&calls);
        let fill = &derived[1];
        assert_eq!(
            fill.policy_id.as_deref(),
            Some("github-copilot-responses-cache-v1")
        );
        assert_eq!(fill.cache_write_status, CacheWriteStatus::Reported);
        assert_eq!(fill.prompt_tokens, Some(55485));
        assert_eq!(fill.cache_read_ratio, Some(0.0));
        assert_eq!(fill.cache_write_ratio, Some(55482.0 / 55485.0));
        assert_eq!(fill.fresh_ratio, Some(3.0 / 55485.0));
        assert_eq!(fill.cost_completeness, EconomicsCompleteness::Complete);
        assert!((fill.pi_prompt_cost.unwrap() - 0.138711).abs() < 1e-12);
        assert!(fill
            .explanation_codes
            .contains(&"piModelRateCostBasis".into()));
        assert!(
            fill.cache_ratio_discontinuity.is_none(),
            "provider switches are not cache discontinuities"
        );
        assert_eq!(derived[2].prompt_tokens, Some(55893));
        assert_eq!(derived[2].cache_read_ratio, Some(55482.0 / 55893.0));
        assert!(derived[2].cache_ratio_discontinuity.is_some());
        assert_eq!(derived[3].prompt_tokens, Some(0));
        assert_eq!(derived[3].cache_write_ratio, None);
        assert_eq!(derived[3].pi_prompt_cost, Some(0.0));
        assert_eq!(
            derived[4].usage_completeness,
            EconomicsCompleteness::Partial
        );
        assert_eq!(derived[4].prompt_tokens, None);
        assert_eq!(
            derived[5].usage_completeness,
            EconomicsCompleteness::Missing
        );
        assert_eq!(
            derived[6].usage_completeness,
            EconomicsCompleteness::Unsupported
        );
        assert_eq!(summary.cache_read_eligible_calls, 4);
        assert_eq!(summary.cache_read_prompt_tokens, Some(113378));
        assert_eq!(summary.cache_read_tokens, Some(56482));
        assert_eq!(summary.cache_read_ratio, Some(56482.0 / 113378.0));
        let mut incomplete = calls[1].clone();
        incomplete.reported_usage.cost.cache_write = None;
        assert_eq!(
            derive_call(&incomplete).cost_completeness,
            EconomicsCompleteness::Partial
        );
        assert_eq!(derive_call(&incomplete).pi_prompt_cost, None);
        incomplete.reported_usage.input = Some(MAX_SAFE_JSON_INTEGER);
        assert_eq!(derive_call(&incomplete).prompt_tokens, None);
        incomplete.target.provider = Some("openai".into());
        assert_eq!(
            derive_call(&incomplete).usage_completeness,
            EconomicsCompleteness::Unsupported
        );
    }

    #[test]
    fn copilot_claude_calls_have_their_own_cache_policy_in_usage_only_economics() {
        let mut call = crate::analysis::test_support::fake_session()
            .model_calls
            .remove(0);
        call.target = ModelTarget {
            provider: Some("github-copilot".into()),
            model: Some("claude-haiku-5.5".into()),
            api: Some("anthropic-messages".into()),
        };
        call.reported_usage = ReportedUsage {
            input: Some(4),
            cache_read: Some(13_728),
            cache_write: Some(28_739),
            output: Some(1_621),
            ..ReportedUsage::default()
        };
        let (derived, _) = derive_usage_only(std::slice::from_ref(&call), Harness::Copilot);
        assert_eq!(
            derived[0].policy_id.as_deref(),
            Some("github-copilot-messages-cache-v1")
        );
        assert_eq!(derived[0].prompt_tokens, Some(42_471));
        let (pi, _) = derive(std::slice::from_ref(&call));
        assert_eq!(pi[0].policy_id, None);
        call.target.api = None;
        let (derived, _) = derive_usage_only(std::slice::from_ref(&call), Harness::Copilot);
        assert_eq!(derived[0].policy_id, None);
        assert_eq!(
            derived[0].cost_completeness,
            CallEconomics::unsupported().cost_completeness
        );
    }

    #[test]
    fn claude_code_usage_gets_cache_figures_without_cost_interpretation() {
        let calls = crate::source::FileReader::ClaudeCode(crate::claude_code::FileKind::Main)
            .load_path(std::path::Path::new(
                "fixtures/claude-code/projects/-synthetic-project/compaction.jsonl",
            ))
            .unwrap()
            .normalized
            .model_calls;
        let (derived, summary) = derive_usage_only(&calls, Harness::ClaudeCode);
        let second = &derived[1];
        assert_eq!(
            second.policy_id.as_deref(),
            Some("anthropic-messages-cache-v1")
        );
        assert_eq!(second.usage_completeness, EconomicsCompleteness::Complete);
        assert_eq!(second.prompt_tokens, Some(431));
        assert_eq!(second.cache_read_ratio, Some(400.0 / 431.0));
        assert_eq!(second.cache_write_ratio, Some(30.0 / 431.0));
        assert_eq!(second.cost_completeness, EconomicsCompleteness::Missing);
        assert_eq!(second.pi_prompt_cost, None);
        for call in &derived {
            assert!(call
                .explanation_codes
                .iter()
                .all(|code| !code.starts_with("piCost")
                    && code != "piModelRateCostBasis"
                    && code != "cacheWriteTtlNotRetained"));
        }
        assert_eq!(summary.cost_basis, EconomicsCostBasis::Unknown);
        assert_eq!(summary.cache_read_eligible_calls, 4);
        assert!(summary
            .explanation_codes
            .contains(&"unknownCostBasis".into()));
        assert!(!summary
            .explanation_codes
            .contains(&"partialPiCostCoverage".into()));
    }

    #[test]
    fn audited_provider_policies_keep_only_supported_disjoint_buckets() {
        let calls = fixture_calls();
        let (derived, summary) = derive(&calls);

        let anthropic = &derived[0];
        assert_eq!(
            anthropic.policy_id.as_deref(),
            Some("anthropic-messages-cache-v1")
        );
        assert_eq!(anthropic.prompt_tokens, Some(60));
        assert_eq!(anthropic.cache_write_status, CacheWriteStatus::Reported);
        assert_eq!(anthropic.cache_read_ratio, Some(1.0 / 3.0));
        assert_eq!(anthropic.cache_write_ratio, Some(0.5));
        assert_eq!(anthropic.fresh_ratio, Some(1.0 / 6.0));
        assert_eq!(
            serde_json::to_value(anthropic).expect("call economics JSON")["cacheWriteStatus"],
            "reported"
        );
        assert_eq!(calls[0].reported_usage.cache_write_1h, Some(7));
        assert_eq!(anthropic.pi_prompt_cost, None);
        assert!(anthropic
            .explanation_codes
            .contains(&"cacheWriteTtlNotRetained".into()));
        assert_eq!(
            derived[1].cost_completeness,
            EconomicsCompleteness::Complete
        );
        assert_eq!(derived[1].pi_prompt_cost, Some(0.0));

        let openai_chat = &derived[2];
        assert_eq!(openai_chat.prompt_tokens, Some(1000));
        assert_eq!(openai_chat.cache_read_ratio, Some(0.1));
        assert_eq!(openai_chat.cache_write_ratio, None);
        assert_eq!(openai_chat.fresh_ratio, Some(0.9));
        assert!((openai_chat.pi_prompt_cost.expect("prompt cost") - 0.00091).abs() < 1.0e-15);
        assert_eq!(
            openai_chat.cache_write_status,
            CacheWriteStatus::NotReported
        );

        let openai_responses = &derived[3];
        assert_eq!(openai_responses.prompt_tokens, Some(1000));
        assert_eq!(openai_responses.cache_read_ratio, Some(0.1));
        assert_eq!(openai_responses.cache_write_ratio, None);
        assert_eq!(openai_responses.fresh_ratio, None);
        assert_eq!(
            openai_responses.cache_write_status,
            CacheWriteStatus::NotRetainedByPi
        );
        assert_eq!(openai_responses.pi_prompt_cost, None);
        let response_json = serde_json::to_value(openai_responses).expect("call economics JSON");
        assert_eq!(response_json["cacheWriteStatus"], "notRetainedByPi");
        assert_eq!(response_json["costCompleteness"], "partial");

        let codex = &derived[4];
        assert_eq!(codex.prompt_tokens, Some(1000));
        assert_eq!(codex.cache_read_ratio, Some(0.2));
        assert_eq!(codex.cache_write_status, CacheWriteStatus::NotRetainedByPi);

        let unsupported = &derived[5];
        assert_eq!(
            unsupported.usage_completeness,
            EconomicsCompleteness::Unsupported
        );
        assert_eq!(
            unsupported.cost_completeness,
            EconomicsCompleteness::Unsupported
        );
        assert_eq!(unsupported.cache_read_ratio, None);
        assert_eq!(unsupported.prompt_tokens, None);

        let mut unexpected_write = calls[2].clone();
        unexpected_write.reported_usage.cache_write = Some(1);
        let unexpected_write = derive_call(&unexpected_write);
        assert_eq!(unexpected_write.policy_id, None);
        assert_eq!(
            unexpected_write.usage_completeness,
            EconomicsCompleteness::Unsupported
        );
        assert!(unexpected_write
            .explanation_codes
            .contains(&"unexpectedCacheWriteBucket".into()));

        assert_eq!(
            derived[6].usage_completeness,
            EconomicsCompleteness::Missing
        );
        assert_eq!(
            derived[7].usage_completeness,
            EconomicsCompleteness::Partial
        );
        assert_eq!(summary.cache_read_eligible_calls, 5);
        assert_eq!(summary.cache_read_prompt_tokens, Some(3060));
        assert_eq!(summary.cache_read_tokens, Some(420));
        assert_eq!(summary.cache_read_ratio, Some(420.0 / 3060.0));
        assert_eq!(summary.usage_completeness.complete, 5);
        assert_eq!(summary.usage_completeness.partial, 1);
        assert_eq!(summary.usage_completeness.missing, 1);
        assert_eq!(summary.usage_completeness.unsupported, 1);
    }

    #[test]
    fn adjacent_cache_ratio_changes_follow_named_thresholds_and_record_context() {
        let calls = fixture_calls();
        let mut previous = calls[2].clone();
        previous.index = 10;
        previous.reported_usage.input = Some(5_000);
        previous.reported_usage.cache_read = Some(5_000);

        let mut current = previous.clone();
        current.index = 11;
        current.reported_usage.input = Some(7_500);
        current.reported_usage.cache_read = Some(2_500);
        current.compaction_before = Some("compact-1".into());

        let (derived, _) = derive(&[previous.clone(), current.clone()]);
        let discontinuity = derived[1]
            .cache_ratio_discontinuity
            .as_ref()
            .expect("25-point adjacent change is recorded");
        assert_eq!(discontinuity.previous_call_index, 10);
        assert_eq!(discontinuity.direction, CacheRatioDirection::Drop);
        assert_eq!(discontinuity.previous_ratio, 0.5);
        assert_eq!(discontinuity.current_ratio, 0.25);
        assert_eq!(discontinuity.delta, CACHE_RATIO_CHANGE_THRESHOLD);
        assert_eq!(discontinuity.magnitude, CacheRatioChangeMagnitude::Notable);
        assert_eq!(discontinuity.method, CACHE_RATIO_CHANGE_METHOD);
        assert_eq!(discontinuity.previous_prompt_tokens, 10_000);
        assert_eq!(discontinuity.current_prompt_tokens, 10_000);
        assert_eq!(
            discontinuity.compaction_before.as_deref(),
            Some("compact-1")
        );

        let json = serde_json::to_value(discontinuity).expect("discontinuity JSON");
        assert_eq!(json["direction"], "drop");
        assert_eq!(json["magnitude"], "notable");
        assert_eq!(json["method"], "adjacent-cache-read-share-v1");
        assert_eq!(json["compactionBefore"], "compact-1");

        let mut large_current = current.clone();
        large_current.reported_usage.input = Some(10_000);
        large_current.reported_usage.cache_read = Some(0);
        let (derived, _) = derive(&[previous.clone(), large_current]);
        assert_eq!(
            derived[1]
                .cache_ratio_discontinuity
                .as_ref()
                .expect("50-point change is recorded")
                .magnitude,
            CacheRatioChangeMagnitude::Large
        );

        let mut rise_previous = previous.clone();
        rise_previous.reported_usage.input = Some(7_500);
        rise_previous.reported_usage.cache_read = Some(2_500);
        let mut rise_current = current.clone();
        rise_current.reported_usage.input = Some(5_000);
        rise_current.reported_usage.cache_read = Some(5_000);
        let (derived, _) = derive(&[rise_previous, rise_current]);
        let rise = derived[1]
            .cache_ratio_discontinuity
            .as_ref()
            .expect("25-point rise is recorded");
        assert_eq!(rise.direction, CacheRatioDirection::Rise);
        assert_eq!(rise.magnitude, CacheRatioChangeMagnitude::Notable);
    }

    #[test]
    fn cache_ratio_changes_reject_small_prompts_target_switches_and_gaps() {
        let calls = fixture_calls();
        let mut previous = calls[2].clone();
        previous.index = 10;
        previous.reported_usage.input = Some(5_000);
        previous.reported_usage.cache_read = Some(5_000);

        let mut below_threshold = previous.clone();
        below_threshold.index = 11;
        below_threshold.reported_usage.input = Some(7_499);
        below_threshold.reported_usage.cache_read = Some(2_501);
        let (derived, _) = derive(&[previous.clone(), below_threshold]);
        assert!(derived[1].cache_ratio_discontinuity.is_none());

        let mut small_prompt = previous.clone();
        small_prompt.reported_usage.input = Some(499);
        small_prompt.reported_usage.cache_read = Some(500);
        let mut changed = previous.clone();
        changed.index = 11;
        changed.reported_usage.input = Some(1_000);
        changed.reported_usage.cache_read = Some(0);
        let (derived, _) = derive(&[small_prompt, changed.clone()]);
        assert!(derived[1].cache_ratio_discontinuity.is_none());

        let mut switched_target = previous.clone();
        switched_target.index = 11;
        switched_target.target.model = Some("different-model".into());
        switched_target.reported_usage.input = Some(10_000);
        switched_target.reported_usage.cache_read = Some(0);
        let (derived, _) = derive(&[previous.clone(), switched_target]);
        assert!(derived[1].cache_ratio_discontinuity.is_none());

        let mut before_gap = previous.clone();
        before_gap.index = 10;
        let mut unsupported = previous.clone();
        unsupported.index = 11;
        unsupported.target = ModelTarget::default();
        let mut after_gap = previous;
        after_gap.index = 12;
        after_gap.reported_usage.input = Some(10_000);
        after_gap.reported_usage.cache_read = Some(0);
        let (derived, _) = derive(&[before_gap, unsupported, after_gap]);
        assert!(derived
            .iter()
            .all(|call| call.cache_ratio_discontinuity.is_none()));
    }

    #[test]
    fn zero_prompt_has_no_ratio_and_overflow_is_partial() {
        let calls = fixture_calls();
        let (derived, _) = derive(&calls);
        assert_eq!(derived[1].prompt_tokens, Some(0));
        assert_eq!(
            derived[1].usage_completeness,
            EconomicsCompleteness::Complete
        );
        assert_eq!(derived[1].cache_read_ratio, None);

        let mut overflow = calls[0].clone();
        overflow.reported_usage.input = Some(u64::MAX);
        overflow.reported_usage.cache_read = Some(1);
        overflow.reported_usage.cache_write = Some(0);
        let derived = derive_call(&overflow);
        assert_eq!(derived.prompt_tokens, None);
        assert_eq!(derived.usage_completeness, EconomicsCompleteness::Partial);

        let mut out_of_range = calls[2].clone();
        out_of_range.reported_usage.input = Some(MAX_SAFE_JSON_INTEGER + 1);
        out_of_range.reported_usage.cache_read = Some(0);
        let derived = derive_call(&out_of_range);
        assert_eq!(derived.prompt_tokens, None);
        assert_eq!(derived.usage_completeness, EconomicsCompleteness::Partial);

        let mut large_a = calls[2].clone();
        large_a.reported_usage.input = Some(MAX_SAFE_JSON_INTEGER);
        large_a.reported_usage.cache_read = Some(0);
        let large_b = large_a.clone();
        let (_, summary) = derive(&[large_a, large_b]);
        assert_eq!(summary.cache_read_eligible_calls, 2);
        assert_eq!(summary.cache_read_prompt_tokens, None);
        assert_eq!(summary.cache_read_tokens, None);
        assert_eq!(summary.cache_read_ratio, None);
        assert!(summary
            .explanation_codes
            .contains(&"cacheReadAggregateOutOfRange".into()));
    }

    #[test]
    fn cache_aggregates_distinguish_no_eligible_from_measured_zero() {
        let unsupported = fixture_calls()
            .into_iter()
            .nth(5)
            .expect("unsupported call");
        let (_, no_eligible) = derive(&[unsupported]);
        assert_eq!(no_eligible.cache_read_eligible_calls, 0);
        assert_eq!(no_eligible.cache_read_prompt_tokens, None);
        assert_eq!(no_eligible.cache_read_tokens, None);
        assert_eq!(no_eligible.cache_read_ratio, None);

        let mut zero = fixture_calls().into_iter().nth(2).expect("OpenAI call");
        zero.reported_usage.input = Some(0);
        zero.reported_usage.cache_read = Some(0);
        let (_, measured_zero) = derive(&[zero]);
        assert_eq!(measured_zero.cache_read_eligible_calls, 1);
        assert_eq!(measured_zero.cache_read_prompt_tokens, Some(0));
        assert_eq!(measured_zero.cache_read_tokens, Some(0));
        assert_eq!(measured_zero.cache_read_ratio, None);
    }

    #[test]
    fn pi_cache_share_rejects_aliases_even_when_totals_match() {
        let calls = fixture_calls();
        let mut mixed = vec![calls[2].clone()];
        mixed[0].reported_usage.cache_read = Some(0);
        mixed[0].reported_usage.cache_write = None;
        mixed[0].reported_usage.total_tokens = Some(905);
        for alias in ["custom", "openrouter-local", "GitHub-Copilot"] {
            let mut call = calls[5].clone();
            call.target.provider = Some(alias.into());
            mixed.push(call);
        }
        let summary = |calls: &[NormalizedModelCall]| {
            derive_with_cost_basis(calls, CostBasis::PiModelRates, CachePrompt::Pi).1
        };
        assert_eq!(summary(&mixed[1..]).cache_read_ratio, None);
        let partial = summary(&mixed);
        assert_eq!(partial.cache_read_eligible_calls, 1);
        assert_eq!(partial.cache_read_ratio, Some(0.0));
        mixed[0].reported_usage.cache_write = Some(1);
        assert_eq!(summary(&mixed).cache_read_eligible_calls, 0);
    }

    #[test]
    fn pi_completions_distinguish_placeholders_zero_and_unsafe_session_sums() {
        let summary = |calls: &[NormalizedModelCall]| {
            derive_with_cost_basis(calls, CostBasis::PiModelRates, CachePrompt::Pi).1
        };
        let mut call = fixture_calls()[5].clone();
        call.reported_usage = ReportedUsage {
            input: Some(0),
            cache_read: Some(0),
            cache_write: Some(0),
            ..Default::default()
        };
        let zero = summary(std::slice::from_ref(&call));
        assert_eq!(zero.cache_read_eligible_calls, 1);
        assert_eq!(zero.cache_read_ratio, None);
        let mut placeholder = call.clone();
        placeholder.reported_usage.placeholder = Some(crate::domain::PlaceholderUsage {
            cache_write_1h: None,
            reasoning: None,
            cost: ReportedCost::default(),
        });
        assert_eq!(summary(&[placeholder]).cache_read_eligible_calls, 0);
        call.reported_usage.input = Some(MAX_SAFE_JSON_INTEGER);
        let overflow = summary(&[call.clone(), call]);
        assert_eq!(overflow.cache_read_eligible_calls, 2);
        assert_eq!(overflow.cache_read_prompt_tokens, None);
        assert_eq!(overflow.cache_read_ratio, None);
    }

    #[test]
    fn pi_completions_require_consistent_measured_input_buckets() {
        let mut call = fixture_calls()[5].clone();
        call.reported_usage = ReportedUsage {
            input: Some(30),
            cache_read: Some(10),
            cache_write: Some(5),
            ..Default::default()
        };
        let summary = derive_with_cost_basis(
            std::slice::from_ref(&call),
            CostBasis::PiModelRates,
            CachePrompt::Pi,
        )
        .1;
        assert_eq!(summary.cache_read_ratio, Some(10.0 / 45.0));
        let invalid: &[fn(&mut ReportedUsage)] = &[
            |u| u.input = None,
            |u| u.cache_read = None,
            |u| u.cache_write = None,
            |u| u.cache_write_1h = Some(6),
            |u| u.total_tokens = Some(44),
            |u| {
                u.output = Some(2);
                u.total_tokens = Some(48);
            },
            |u| {
                u.reasoning = Some(2);
                u.output = Some(1);
            },
            |u| {
                u.reasoning = Some(2);
                u.total_tokens = Some(46);
            },
            |u| u.input = Some(MAX_SAFE_JSON_INTEGER),
            |u| u.output = Some(MAX_SAFE_JSON_INTEGER),
        ];
        for change in invalid {
            let mut bad = call.clone();
            change(&mut bad.reported_usage);
            assert_eq!(pi_completions_prompt(&bad), None);
        }
        call.reported_usage.total_tokens = Some(47);
        assert_eq!(pi_completions_prompt(&call), Some(45));
        call.stop_reason = Some("compaction-call".into());
        assert_eq!(pi_completions_prompt(&call), None);
    }

    #[test]
    fn opencode_cache_share_uses_only_measured_input_buckets() {
        let mut template = fixture_calls().remove(0);
        template.target.provider = Some("github-copilot".into());
        template.target.api = None;
        let call = |input, cache_read, cache_write| {
            let mut call = template.clone();
            call.reported_usage = ReportedUsage {
                input,
                cache_read,
                cache_write,
                ..ReportedUsage::default()
            };
            call
        };
        let summary = |calls: &[NormalizedModelCall]| {
            derive_with_cost_basis(
                calls,
                CostBasis::SourceModelRates,
                CachePrompt::OpenCodeRecorded,
            )
            .1
        };
        let mut placeholder = call(Some(0), Some(0), Some(0));
        placeholder.reported_usage.placeholder = Some(crate::domain::PlaceholderUsage {
            cache_write_1h: None,
            reasoning: None,
            cost: ReportedCost::default(),
        });
        let mut calls = vec![
            placeholder,
            call(None, Some(90), Some(1)),
            call(Some(90), None, Some(1)),
            call(Some(1), Some(90), None),
        ];
        let missing = summary(&calls);
        assert_eq!(missing.cache_read_eligible_calls, 0);
        assert_eq!(missing.cache_read_ratio, None);
        calls.push(call(Some(0), Some(0), Some(0)));
        let zero = summary(&calls);
        assert_eq!(zero.cache_read_eligible_calls, 1);
        assert_eq!(zero.cache_read_ratio, None);
        calls.push(call(Some(10), Some(0), Some(20)));
        assert_eq!(summary(&calls).cache_read_ratio, Some(0.0));
        calls.push(call(Some(5), Some(5), Some(0)));
        let partial = summary(&calls);
        assert_eq!(partial.cache_read_eligible_calls, 3);
        assert_eq!(partial.cache_read_ratio, Some(5.0 / 40.0));
        calls.push(call(Some(MAX_SAFE_JSON_INTEGER), Some(0), Some(0)));
        let overflow = summary(&calls);
        assert_eq!(overflow.cache_read_eligible_calls, 4);
        assert_eq!(overflow.cache_read_prompt_tokens, None);
        assert_eq!(overflow.cache_read_tokens, None);
        assert_eq!(overflow.cache_read_ratio, None);
        assert!(overflow
            .explanation_codes
            .contains(&"cacheReadAggregateOutOfRange".into()));
    }

    #[test]
    fn non_pi_cost_basis_does_not_claim_pi_derived_economics() {
        let calls = fixture_calls();
        let (derived, summary) =
            derive_with_cost_basis(&calls, CostBasis::SourceModelRates, CachePrompt::Policy);
        assert_eq!(summary.cache_read_eligible_calls, 0);
        assert_eq!(summary.cost_basis, EconomicsCostBasis::SourceModelRates);
        assert!(derived.iter().all(|call| {
            call.policy_id.is_none()
                && call.pi_prompt_cost.is_none()
                && call
                    .explanation_codes
                    .contains(&"unsupportedDerivedEconomicsCostBasis".into())
                && !call
                    .explanation_codes
                    .contains(&"piModelRateCostBasis".into())
        }));
        assert!(summary.supported_policy_ids.is_empty());
    }

    #[test]
    fn invalid_cost_components_are_partial_not_used_as_prompt_cost() {
        let mut call = fixture_calls().remove(2);
        call.reported_usage.cost.input = Some(f64::INFINITY);
        let derived = derive_call(&call);
        assert_eq!(derived.cost_completeness, EconomicsCompleteness::Partial);
        assert_eq!(derived.pi_prompt_cost, None);
    }

    #[test]
    fn inconsistent_cost_total_is_diagnostic_not_rebalanced() {
        let mut call = fixture_calls().remove(0);
        call.reported_usage.cost.total = Some(10.0);
        let derived = derive_call(&call);
        assert_eq!(derived.pi_prompt_cost, None);
        assert!(derived
            .explanation_codes
            .contains(&"piCostTotalDiffersFromComponents".into()));

        call.reported_usage.cost.total = Some(0.000094 + COST_SUM_TOLERANCE_USD / 2.0);
        let within_tolerance = derive_call(&call);
        assert!(!within_tolerance
            .explanation_codes
            .contains(&"piCostTotalDiffersFromComponents".into()));
    }
}
