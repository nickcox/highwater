import { AnalysisValidationError, assertUnique } from './analysis-validation';
import type { WireSessionAnalysis } from './types';

// Check only data consumed by the viewer. Unknown fields are deliberately ignored.
type Check = (value: unknown) => boolean;
const text: Check = (v) => typeof v === 'string';
// URI encoding throws on lone surrogates. Unicode mode leaves valid pairs intact.
const id: Check = (v) =>
  typeof v === 'string' && v.trim().length > 0 && !/[\uD800-\uDFFF]/u.test(v);
const bool: Check = (v) => typeof v === 'boolean';
const finite: Check = Number.isFinite;
const integer: Check = Number.isSafeInteger;
const count: Check = (v) => typeof v === 'number' && integer(v) && v >= 0;
const amount: Check = (v) => typeof v === 'number' && finite(v) && v >= 0;
const ratio: Check = (v) => typeof v === 'number' && amount(v) && v <= 1;
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const optional =
  (check: Check): Check =>
  (v) =>
    v === undefined || check(v);
const tokens = nullable(count);
const label = nullable(text);
export const record = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
const fields = (checks: Record<string, Check>): Check => {
  const entries = Object.entries(checks);
  return (v) => {
    if (!record(v)) return false;
    for (const [key, check] of entries) {
      try {
        if (!check(v[key])) throw new AnalysisValidationError('Invalid value');
      } catch (error) {
        if (error instanceof AnalysisValidationError)
          throw new AnalysisValidationError(`${key}: ${error.message}`);
        throw error;
      }
    }
    return true;
  };
};
const list =
  (check: Check): Check =>
  (v) => {
    if (!Array.isArray(v)) return false;
    for (const item of v) if (!check(item)) return false;
    return true;
  };
const identifiers = list(id);
const codes: Check = (v) => Array.isArray(v) && identifiers(v) && new Set(v).size === v.length;
const coverage = fields({
  completeItems: count,
  partialItems: count,
  unavailableItems: count,
  totalItems: count,
  coveredCalls: count,
  totalCalls: count,
});
const recorded = fields({ recordedCalls: count, failedAttemptCalls: count, missingCalls: count });
const completeness = fields({
  complete: count,
  partial: count,
  missing: count,
  unsupported: count,
});
const distribution = fields({
  count,
  average: nullable(amount),
  median: nullable(amount),
  p90: nullable(amount),
  max: optional(nullable(amount)),
  maxFirstCall: optional(tokens),
});
const instant = nullable(
  (v) => typeof v === 'number' && integer(v) && finite(new Date(v).getTime()),
);
const rawCost = (value: Check) =>
  fields({ input: value, output: value, cacheRead: value, cacheWrite: value, total: value });
const zero: Check = (v) => v === 0;
const usage = fields({
  input: tokens,
  output: tokens,
  cacheRead: tokens,
  cacheWrite: tokens,
  cacheWrite1h: tokens,
  reasoning: tokens,
  totalTokens: tokens,
  recordedOutput: tokens,
  outputReasoningRelationship: id,
  placeholder: nullable(
    fields({
      reason: (v) => v === 'failedAttempt',
      input: zero,
      output: zero,
      cacheRead: zero,
      cacheWrite: zero,
      totalTokens: zero,
      reasoning: nullable(zero),
      cacheWrite1h: nullable(zero),
      cost: nullable(rawCost(nullable(zero))),
    }),
  ),
});
const reported = {
  reportedPromptTokens: tokens,
  reportedCompletionTokens: tokens,
  reportedTotalTokens: tokens,
  reportedUsageCompleteness: id,
};
const change = fields({
  previousCallIndex: count,
  previousRatio: ratio,
  currentRatio: ratio,
  delta: ratio,
  direction: id,
  method: id,
  magnitude: id,
  previousPromptTokens: count,
  currentPromptTokens: count,
  compactionBefore: nullable(id),
});
const call = fields({
  index: count,
  sourceRecordId: text,
  provider: label,
  model: label,
  api: label,
  stopReason: label,
  retried: optional(bool),
  compactionBefore: nullable(id),
  tokenizationProfileId: nullable(id),
  usage,
  ...reported,
  cumulativeReportedPromptTokens: tokens,
  cumulativeReportedCompletionTokens: tokens,
  cumulativeReportedReasoningTokens: tokens,
  cumulativeReportedUsageCompleteness: id,
  cost: nullable(rawCost(nullable(finite))),
  timing: fields({
    startedAtMs: instant,
    recordedAtMs: instant,
    durationMs: nullable((v) => count(v) && v !== 0),
    effectiveOutputTokensPerSecond: nullable(amount),
    basis: nullable(id),
  }),
  transitionItemCounts: fields({ added: count, retained: count, dropped: count }),
  toolCallsAfter: list(fields({ id, name: text, failed: bool })),
  tokenAnalysis: fields({
    ...reported,
    calculatedVisibleTokens: tokens,
    knownFramingOverheadTokens: tokens,
    calculatedRequestTokens: tokens,
    residualTokens: nullable(integer),
    residualPercent: nullable(finite),
    status: id,
    explanationCodes: codes,
    estimateCoverage: coverage,
    addedTokens: tokens,
    retainedTokens: tokens,
    droppedTokens: tokens,
    metricsIncludePartialEstimates: bool,
    age: fields({
      oldestLiveItemAgeCalls: tokens,
      medianLiveItemAgeCalls: nullable(amount),
      tokenWeightedMeanAgeCalls: nullable(amount),
      itemsAtLeast5CallsOld: count,
      itemsAtLeast10CallsOld: count,
      itemsAtLeast20CallsOld: count,
    }),
  }),
  economics: fields({
    policyId: optional(nullable(id)),
    usageCompleteness: id,
    costCompleteness: id,
    cacheWriteStatus: id,
    promptTokens: tokens,
    cacheReadMeasured: optional(bool),
    cacheReadRatio: nullable(ratio),
    cacheWriteRatio: nullable(ratio),
    freshRatio: nullable(ratio),
    piPromptCost: nullable(amount),
    cacheRatioDiscontinuity: nullable(change),
    explanationCodes: codes,
  }),
});
const item = fields({
  id,
  kind: id,
  label: text,
  preview: nullable(
    fields({
      kind: id,
      text,
      truncated: bool,
      expandedText: optional(text),
      expandedTruncated: optional(bool),
    }),
  ),
  sourceRecordId: label,
  sourceToolCallId: label,
  firstModelCall: count,
  lastModelCall: count,
  displayWeight: amount,
  ageAtFinalModelCall: optional(tokens),
  presence: list(fields({ startCall: count, endCall: count })),
  presenceCallCount: count,
  metadata: (v) => record(v) && Object.values(v).every(text),
  tokenTurns: tokens,
  tokenTurnsCoverage: coverage,
  tokenEstimates: list(
    fields({ profileId: id, tokens, method: id, coverage: id, noteCodes: codes }),
  ),
});
const totals = {
  reportedPromptTokens: tokens,
  reportedCompletionTokens: tokens,
  reportedReasoningTokens: tokens,
  reportedUsageCoverage: recorded,
};
const shape = fields({
  session: fields({
    id,
    source: id,
    title: label,
    workingDirectory: label,
    recordsCostComponents: optional(bool),
    callTimingBasis: optional(id),
    ...totals,
    reportedUsageCompleteness: id,
    reportedCostCoverage: recorded,
    reportedCostTotal: nullable(amount),
    calculatedTokenTurns: tokens,
    calculatedTokenTurnsCoverage: coverage,
    peakCalculatedVisibleTokens: tokens,
    reconciliationCompleteCalls: count,
    reconciliationComparableCalls: count,
    medianAbsoluteResidualPercent: nullable(amount),
    maximumAbsoluteResidualPercent: nullable(amount),
    negativeResidualCalls: count,
  }),
  displayWeightUnit: id,
  tokenAnalysis: fields({
    chartUnit: id,
    policy: id,
    fallbackReason: label,
    profiles: list(
      fields({
        id,
        provider: text,
        model: text,
        api: label,
        tokenizerFamily: text,
        method: id,
        version: count,
        rule: text,
      }),
    ),
    itemEstimateCoverage: coverage,
    tokenizerMethods: (v) => record(v) && Object.values(v).every(count),
  }),
  economics: fields({
    costBasis: id,
    supportedPolicyIds: optional(codes),
    cacheReadPromptTokens: optional(tokens),
    usageCompleteness: completeness,
    costCompleteness: completeness,
    cacheReadEligibleCalls: count,
    cacheReadTokens: tokens,
    cacheReadRatio: nullable(ratio),
    explanationCodes: codes,
  }),
  userTurnStats: optional(
    fields({
      calls: distribution,
      costUsd: distribution,
      elapsedMs: distribution,
      estimatedTimes: count,
    }),
  ),
  turns: optional(
    list(
      fields({
        firstCall: count,
        lastCall: count,
        prompt: label,
        promptItemId: optional(nullable(id)),
        promptIsTyped: optional(bool),
        durationMs: tokens,
        durationEstimated: optional(bool),
        status: nullable(id),
        combinedCalls: bool,
        summary: optional(
          fields({ ...totals, firstCallInputTokens: tokens, lastCallInputTokens: tokens }),
        ),
      }),
    ),
  ),
  modelCalls: list(call),
  contextItems: list(item),
  compactions: list(
    fields({
      id,
      beforeModelCall: count,
      summaryItemId: id,
      sourceItemIds: codes,
      retainedItemIds: codes,
      tokensBefore: tokens,
      details: record,
    }),
  ),
  lineage: list(fields({ from: id, to: id, kind: id })),
});

export function assertShape(input: WireSessionAnalysis) {
  if (!shape(input)) throw new AnalysisValidationError('Invalid analysis');
  const profiles = input.tokenAnalysis.profiles.map((p) => p.id);
  assertUnique(profiles, 'profile ID');
  const known = new Set(profiles);
  const validCall = (index: number) => index >= 1 && index <= input.modelCalls.length;
  for (const item of input.contextItems) {
    for (const estimate of item.tokenEstimates)
      if (!known.has(estimate.profileId))
        throw new AnalysisValidationError('Unknown estimate profile');
  }
  const compactions = new Set(input.compactions.map((event) => event.id));
  for (const call of input.modelCalls) {
    if (!validCall(call.index)) throw new AnalysisValidationError('Invalid model-call index');
    if (call.tokenizationProfileId !== null && !known.has(call.tokenizationProfileId))
      throw new AnalysisValidationError('Unknown call profile');
    assertUnique(
      call.toolCallsAfter.map((tool) => tool.id),
      'tool call ID',
    );
    const change = call.economics.cacheRatioDiscontinuity;
    if (change && !validCall(change.previousCallIndex))
      throw new AnalysisValidationError('Missing previous call');
    for (const ref of [call.compactionBefore, change?.compactionBefore])
      if (ref != null && !compactions.has(ref))
        throw new AnalysisValidationError('Missing compaction');
    const { usage } = call;
    if (
      usage.placeholder &&
      [
        usage.input,
        usage.output,
        usage.recordedOutput,
        usage.cacheRead,
        usage.cacheWrite,
        usage.cacheWrite1h,
        usage.reasoning,
        usage.totalTokens,
        call.reportedPromptTokens,
        call.reportedCompletionTokens,
        call.reportedTotalTokens,
        call.tokenAnalysis.reportedPromptTokens,
        call.tokenAnalysis.reportedCompletionTokens,
        call.tokenAnalysis.reportedTotalTokens,
        call.cost,
        call.economics.promptTokens,
        call.economics.cacheReadRatio,
        call.economics.cacheWriteRatio,
        call.economics.freshRatio,
        call.economics.piPromptCost,
        change,
        call.costAssessment?.amount,
        call.timing.effectiveOutputTokensPerSecond,
      ].some((v) => v !== null)
    )
      throw new AnalysisValidationError('Failed attempt placeholder has measured usage');
  }
  if (input.userTurnStats)
    for (const row of [
      input.userTurnStats.calls,
      input.userTurnStats.costUsd,
      input.userTurnStats.elapsedMs,
    ])
      if (row.maxFirstCall != null && !validCall(row.maxFirstCall))
        throw new AnalysisValidationError('Unknown statistics call');
}
