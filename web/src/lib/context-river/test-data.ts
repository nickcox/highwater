import { emptyCompactionDetails } from '../compaction-details';
import { ANALYSIS_SCHEMA_VERSION } from '../analysis';
import type {
  CallTokenAnalysis,
  ContextItem,
  ContextItemTokenEstimate,
  CostAssessment,
  CostSummary,
  CoverageSummary,
  ModelCall,
  SessionAnalysis,
} from '../types';

const coverage = (
  completeItems: number,
  totalItems: number,
  coveredCalls = totalItems,
  totalCalls = totalItems,
): CoverageSummary => ({
  completeItems,
  partialItems: 0,
  unavailableItems: 0,
  totalItems,
  coveredCalls,
  totalCalls,
});
const age = {
  oldestLiveItemAgeCalls: 0,
  medianLiveItemAgeCalls: 0,
  tokenWeightedMeanAgeCalls: 0,
  itemsAtLeast5CallsOld: 0,
  itemsAtLeast10CallsOld: 0,
  itemsAtLeast20CallsOld: 0,
};
const unsupportedEconomics = (): ModelCall['economics'] => ({
  policyId: null,
  usageCompleteness: 'unsupported',
  costCompleteness: 'unsupported',
  cacheWriteStatus: 'unsupported',
  promptTokens: null,
  cacheReadRatio: null,
  cacheWriteRatio: null,
  freshRatio: null,
  piPromptCost: null,
  cacheRatioDiscontinuity: null,
  explanationCodes: ['unsupportedEconomicsPolicy'],
});

function callAnalysis(
  visible: number,
  added: number,
  retained: number,
  dropped: number,
  reuse: number | null,
): CallTokenAnalysis {
  return {
    reportedPromptTokens: null,
    reportedCompletionTokens: 2,
    reportedTotalTokens: null,
    reportedUsageCompleteness: 'partial',
    calculatedVisibleTokens: visible,
    knownFramingOverheadTokens: null,
    calculatedRequestTokens: null,
    residualTokens: null,
    residualPercent: null,
    status: 'unavailable',
    explanationCodes: ['providerUsageIncomplete'],
    estimateCoverage: coverage(2, 2),
    addedTokens: added,
    retainedTokens: retained,
    droppedTokens: dropped,
    reuse,
    metricsIncludePartialEstimates: false,
    age,
  };
}
const estimate = (tokens: number): ContextItemTokenEstimate => ({
  profileId: 'profile-1',
  tokens,
  method: 'characterHeuristic',
  coverage: 'complete',
  noteCodes: ['heuristicTokenizer'],
});
const usage = {
  placeholder: null,
  input: 10,
  output: 2,
  recordedOutput: 2,
  outputReasoningRelationship: 'includesReasoning' as const,
  cacheRead: null,
  cacheWrite: null,
  cacheWrite1h: null,
  reasoning: null,
  totalTokens: null,
};
const cumulativeFields = {
  cumulativeReportedPromptTokens: null,
  cumulativeReportedCompletionTokens: null,
  cumulativeReportedReasoningTokens: null,
  cumulativeReportedUsageCompleteness: 'partial' as const,
};

export function recordedCostAssessment(total: number | null | undefined): CostAssessment {
  const recorded = total !== null && total !== undefined && total > 0;
  return {
    kind: recorded ? 'recorded' : 'unknown',
    amount: recorded ? total : null,
    amountHigh: null,
    recordedByHarness: total ?? null,
    billingMode: recorded ? 'perToken' : null,
    classificationRule: recorded ? 'recordedCost' : 'noPrice',
    rate: null,
  };
}

export function costAssessmentOf(
  kind: CostAssessment['kind'],
  amount: number | null,
): CostAssessment {
  const subscription = kind === 'apiEquivalent';
  return {
    kind,
    amount: kind === 'unknown' ? null : amount,
    amountHigh: null,
    recordedByHarness: kind === 'recorded' ? amount : null,
    billingMode: kind === 'unknown' ? null : subscription ? 'subscription' : 'perToken',
    classificationRule:
      kind === 'recorded' ? 'recordedCost' : kind === 'unknown' ? 'noPrice' : 'perTokenDefault',
    rate:
      kind === 'estimated' || kind === 'apiEquivalent' || kind === 'free'
        ? {
            provider: 'test',
            model: 'm',
            labEquivalent: subscription,
            validFrom: null,
            startBasis: 'modelsDevCommit',
            source: 'https://github.com/sst/models.dev/commit/test',
          }
        : null,
  };
}

export function costSummaryFor(calls: ModelCall[]): CostSummary {
  const subtotal = (kinds: string[]) => {
    const amounts = calls
      .map((call) => call.costAssessment)
      .filter((cost) => kinds.includes(cost.kind) && cost.amount !== null);
    const low = amounts.reduce((total, cost) => total + cost.amount!, 0);
    const high = amounts.reduce((total, cost) => total + (cost.amountHigh ?? cost.amount!), 0);
    return amounts.length
      ? { low, high, calls: amounts.length }
      : { low: null, high: null, calls: 0 };
  };
  const unknown = calls.filter((call) => call.costAssessment.kind === 'unknown');
  const failed = unknown.filter(
    (call) => call.costAssessment.classificationRule === 'failedAttempt',
  );
  return {
    billed: subtotal(['recorded', 'estimated', 'free']),
    apiEquivalent: subtotal(['apiEquivalent']),
    unknownCalls: unknown.length - failed.length,
    failedAttemptCalls: failed.length,
    priceData: {
      modelsDevCommit: 'test',
      modelsDevCommittedAt: '2026-10-10T00:00:00Z',
      amendmentsImportedFrom: null,
    },
  };
}

function emptyTiming() {
  return {
    startedAtMs: null,
    recordedAtMs: null,
    durationMs: null,
    effectiveOutputTokensPerSecond: null,
    basis: null,
  };
}

export function testAnalysis(): SessionAnalysis {
  const calls: ModelCall[] = [
    {
      index: 1,
      sourceRecordId: 'call1',
      timing: emptyTiming(),
      provider: 'test',
      model: 'm',
      api: null,
      usage,
      reportedPromptTokens: null,
      reportedCompletionTokens: 2,
      reportedTotalTokens: null,
      reportedUsageCompleteness: 'partial' as const,
      ...cumulativeFields,
      cost: null,
      stopReason: 'toolUse',
      contextItemIds: ['a', 'gap'],
      addedItemIds: ['a', 'gap'],
      droppedItemIds: [],
      transitionItemCounts: { added: 2, retained: 0, dropped: 0 },
      toolCallsAfter: [{ id: 'tool-1', name: 'bash', failed: false }],
      compactionBefore: null,
      tokenizationProfileId: 'profile-1',
      tokenAnalysis: callAnalysis(85, 85, 0, 0, null),
      economics: unsupportedEconomics(),
      costAssessment: recordedCostAssessment(null),
    },
    {
      index: 2,
      sourceRecordId: 'call2',
      timing: emptyTiming(),
      provider: 'test',
      model: 'm',
      api: null,
      usage,
      reportedPromptTokens: null,
      reportedCompletionTokens: 2,
      reportedTotalTokens: null,
      reportedUsageCompleteness: 'partial' as const,
      ...cumulativeFields,
      cost: { input: null, output: null, cacheRead: null, cacheWrite: null, total: 0.01 },
      stopReason: 'stop',
      contextItemIds: ['a', 'retained'],
      addedItemIds: ['retained'],
      droppedItemIds: ['gap'],
      transitionItemCounts: { added: 1, retained: 1, dropped: 1 },
      toolCallsAfter: [],
      compactionBefore: null,
      tokenizationProfileId: 'profile-1',
      tokenAnalysis: callAnalysis(95, 15, 80, 5, 1 - 5 / 100),
      economics: unsupportedEconomics(),
      costAssessment: recordedCostAssessment(0.01),
    },
    {
      index: 3,
      sourceRecordId: 'call3',
      timing: emptyTiming(),
      provider: 'test',
      model: 'm',
      api: null,
      usage,
      reportedPromptTokens: null,
      reportedCompletionTokens: 2,
      reportedTotalTokens: null,
      reportedUsageCompleteness: 'partial' as const,
      ...cumulativeFields,
      cost: { input: null, output: null, cacheRead: null, cacheWrite: null, total: 0.02 },
      stopReason: 'stop',
      contextItemIds: ['summary', 'retained'],
      addedItemIds: ['summary'],
      droppedItemIds: ['a'],
      transitionItemCounts: { added: 1, retained: 1, dropped: 1 },
      toolCallsAfter: [],
      compactionBefore: 'compact-1',
      tokenizationProfileId: 'profile-1',
      tokenAnalysis: callAnalysis(40, 25, 15, 80, 1 - 80 / 120),
      economics: unsupportedEconomics(),
      costAssessment: recordedCostAssessment(0.02),
    },
    {
      index: 4,
      sourceRecordId: 'call4',
      timing: emptyTiming(),
      provider: 'test',
      model: 'm',
      api: null,
      usage,
      reportedPromptTokens: null,
      reportedCompletionTokens: 2,
      reportedTotalTokens: null,
      reportedUsageCompleteness: 'partial' as const,
      ...cumulativeFields,
      cost: { input: null, output: null, cacheRead: null, cacheWrite: null, total: 0.03 },
      stopReason: 'stop',
      contextItemIds: ['summary', 'retained', 'gap'],
      addedItemIds: ['gap'],
      droppedItemIds: [],
      transitionItemCounts: { added: 1, retained: 2, dropped: 0 },
      toolCallsAfter: [],
      compactionBefore: null,
      tokenizationProfileId: 'profile-1',
      tokenAnalysis: callAnalysis(45, 5, 40, 0, 1 - 5 / 45),
      economics: unsupportedEconomics(),
      costAssessment: recordedCostAssessment(0.03),
    },
  ];
  // Calls and separately created fixtures must not share mutable usage buckets.
  for (const call of calls) call.usage = { ...call.usage };
  const items: ContextItem[] = [
    {
      id: 'a',
      kind: 'toolResult' as const,
      label: 'bash: npm test',
      preview: null,
      sourceRecordId: 'a-entry',
      sourceToolCallId: 'tool-1',
      firstModelCall: 1,
      lastModelCall: 2,
      ageAtFinalModelCall: 3,
      displayWeight: 80,
      presence: [{ startCall: 1, endCall: 2 }],
      presenceCallCount: 2,
      metadata: { toolName: 'bash' },
      tokenEstimates: [estimate(80)],
      tokenTurns: 160,
      tokenTurnsCoverage: coverage(1, 1, 2, 2),
    },
    {
      id: 'retained',
      kind: 'userMessage' as const,
      label: 'retained tail',
      preview: null,
      sourceRecordId: 'r-entry',
      sourceToolCallId: null,
      firstModelCall: 2,
      lastModelCall: 4,
      ageAtFinalModelCall: 2,
      displayWeight: 15,
      presence: [{ startCall: 2, endCall: 4 }],
      presenceCallCount: 3,
      metadata: {},
      tokenEstimates: [estimate(15)],
      tokenTurns: 45,
      tokenTurnsCoverage: coverage(1, 1, 3, 3),
    },
    {
      id: 'summary',
      kind: 'compactionSummary' as const,
      label: 'Compaction summary',
      preview: null,
      sourceRecordId: 'c-entry',
      sourceToolCallId: null,
      firstModelCall: 3,
      lastModelCall: 4,
      ageAtFinalModelCall: 1,
      displayWeight: 25,
      presence: [{ startCall: 3, endCall: 4 }],
      presenceCallCount: 2,
      metadata: {},
      tokenEstimates: [estimate(25)],
      tokenTurns: 50,
      tokenTurnsCoverage: coverage(1, 1, 2, 2),
    },
    {
      id: 'gap',
      kind: 'customMessage' as const,
      label: '<img src=x onerror=alert(1)>',
      preview: null,
      sourceRecordId: 'g-entry',
      sourceToolCallId: null,
      firstModelCall: 1,
      lastModelCall: 4,
      ageAtFinalModelCall: 3,
      displayWeight: 5,
      presence: [
        { startCall: 1, endCall: 1 },
        { startCall: 4, endCall: 4 },
      ],
      presenceCallCount: 2,
      metadata: {},
      tokenEstimates: [estimate(5)],
      tokenTurns: 10,
      tokenTurnsCoverage: coverage(1, 1, 2, 2),
    },
  ];
  const itemEstimateCoverage = coverage(4, 4, 9, 9);
  return {
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    tokenAnalysis: {
      policy: 'heuristic',
      chartUnit: 'estimatedTokens',
      fallbackReason: 'best-effort-tokenization',
      profiles: [
        {
          id: 'profile-1',
          provider: 'test',
          model: 'm',
          api: null,
          tokenizerFamily: 'unicode-scalar-div-4',
          method: 'characterHeuristic',
          version: 1,
          rule: 'test',
        },
      ],
      itemEstimateCoverage,
      tokenizerMethods: { characterHeuristic: 4 },
      medianAbsoluteResidualPercent: null,
      maximumAbsoluteResidualPercent: null,
      negativeResidualCalls: 0,
    },
    economics: {
      costBasis: 'piModelRates',
      supportedPolicyIds: [],
      usageCompleteness: { complete: 0, partial: 0, missing: 0, unsupported: 4 },
      costCompleteness: { complete: 0, partial: 0, missing: 0, unsupported: 4 },
      cacheReadEligibleCalls: 0,
      cacheReadPromptTokens: 0,
      cacheReadTokens: 0,
      cacheReadRatio: null,
      explanationCodes: ['unsupportedEconomicsPolicy', 'piModelRateCostBasis'],
    },
    session: {
      id: 'test',
      source: 'fake',
      title: null,
      workingDirectory: '/tmp/test',
      reportedPromptTokens: null,
      reportedCompletionTokens: 8,
      reportedReasoningTokens: null,
      reportedCostTotal: 0.06,
      reportedCostCoverage: { recordedCalls: 3, failedAttemptCalls: 0, missingCalls: 1 },
      reportedUsageCompleteness: 'partial',
      reportedUsageCoverage: { recordedCalls: 0, failedAttemptCalls: 0, missingCalls: 4 },
      calculatedTokenTurns: 265,
      calculatedTokenTurnsCoverage: itemEstimateCoverage,
      peakCalculatedVisibleTokens: 95,
      reconciliationCompleteCalls: 0,
      reconciliationComparableCalls: 0,
      medianAbsoluteResidualPercent: null,
      maximumAbsoluteResidualPercent: null,
      negativeResidualCalls: 0,
      costSummary: costSummaryFor(calls),
    },
    displayWeightUnit: 'estimatedTokens',
    modelCalls: calls,
    contextItems: items,
    compactions: [
      {
        id: 'compact-1',
        beforeModelCall: 3,
        sourceItemIds: ['a'],
        retainedItemIds: ['retained'],
        summaryItemId: 'summary',
        tokensBefore: 100,
        details: emptyCompactionDetails(),
      },
    ],
    lineage: [{ from: 'a', to: 'summary', kind: 'frameworkCompaction' }],
  };
}

export function adjacentCompactionAnalysis(): SessionAnalysis {
  const analysis = testAnalysis();
  const original = analysis.compactions[0];
  original.id = 'a-close';
  analysis.modelCalls[2].compactionBefore = original.id;
  const summary = analysis.contextItems.find((item) => item.id === original.summaryItemId)!;
  analysis.contextItems.push({
    ...structuredClone(summary),
    id: 'other',
    sourceRecordId: 'other-entry',
    label: 'Other summary',
  });
  for (const call of analysis.modelCalls.slice(2)) {
    call.contextItemIds.push('other');
    if (call.index === 3) {
      call.addedItemIds.push('other');
      call.transitionItemCounts.added++;
    } else call.transitionItemCounts.retained++;
  }
  analysis.compactions.push({
    ...original,
    id: 'a',
    summaryItemId: 'other',
    details: { ...original.details, summaryCall: 2 },
  });
  analysis.lineage.push({ from: 'a', to: 'other', kind: 'frameworkCompaction' });
  return analysis;
}

/** Pi's compaction call reads only its input, so removed and kept items end before it. */
export function compactionCallAnalysis(): SessionAnalysis {
  const analysis = testAnalysis();
  const [first, second, afterCompaction, last] = analysis.modelCalls;
  const compactionCall: ModelCall = {
    ...afterCompaction!,
    sourceRecordId: 'compaction-call',
    stopReason: 'compaction-call',
    contextItemIds: ['input'],
    addedItemIds: ['input'],
    droppedItemIds: ['a', 'retained'],
    transitionItemCounts: { added: 1, retained: 0, dropped: 2 },
    compactionBefore: null,
    tokenAnalysis: callAnalysis(60, 60, 0, 95, 0),
  };
  analysis.modelCalls = [
    first!,
    second!,
    { ...compactionCall, index: 3, usage: { ...compactionCall.usage } },
    {
      ...afterCompaction!,
      index: 4,
      addedItemIds: ['summary', 'retained'],
      droppedItemIds: ['input'],
      transitionItemCounts: { added: 2, retained: 0, dropped: 1 },
      usage: { ...afterCompaction!.usage },
    },
    { ...last!, index: 5, usage: { ...last!.usage } },
  ];
  const byId = new Map(analysis.contextItems.map((item) => [item.id, item]));
  const shifted = (id: string, presence: ContextItem['presence']): ContextItem => ({
    ...byId.get(id)!,
    presence,
    presenceCallCount: presence.reduce(
      (total, range) => total + range.endCall - range.startCall + 1,
      0,
    ),
    firstModelCall: presence[0]!.startCall,
    lastModelCall: presence[presence.length - 1]!.endCall,
  });
  analysis.contextItems = [
    byId.get('a')!,
    shifted('retained', [
      { startCall: 2, endCall: 2 },
      { startCall: 4, endCall: 5 },
    ]),
    shifted('summary', [{ startCall: 4, endCall: 5 }]),
    shifted('gap', [
      { startCall: 1, endCall: 1 },
      { startCall: 5, endCall: 5 },
    ]),
    {
      ...byId.get('summary')!,
      id: 'input',
      kind: 'unrecordedContext',
      label: 'Compaction input · not recorded',
      sourceRecordId: 'c-entry',
      presence: [{ startCall: 3, endCall: 3 }],
      presenceCallCount: 1,
      firstModelCall: 3,
      lastModelCall: 3,
      metadata: { compactionInput: 'true' },
      tokenEstimates: [estimate(60)],
    },
  ];
  analysis.compactions = [
    {
      ...analysis.compactions[0]!,
      beforeModelCall: 4,
      details: { ...analysis.compactions[0]!.details, summaryCall: 3 },
    },
  ];
  return analysis;
}
