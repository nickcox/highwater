import type {
  ContextItemKind,
  IndexedAnalysis,
  ModelCall,
  SessionAnalysis,
  WireSessionAnalysis,
  CallTiming,
  CallEconomics,
} from './types';
import { AnalysisValidationError, assertUnique } from './analysis-validation';
import { assertShape, record } from './analysis-shape';
import { assertCostSummary, displayCost } from './cost-validation';
import { assertReconstruction } from './reconstruction';
import { validateAndIndexAnalysis } from './analysis-structure';
import { cachePolicy } from './economics-policy';
export { AnalysisValidationError } from './analysis-validation';
export const ANALYSIS_SCHEMA_VERSION = 1;
const KNOWN_KINDS = new Set<ContextItemKind>([
  'system',
  'toolDefinition',
  'userMessage',
  'assistantMessage',
  'toolResult',
  'compactionSummary',
  'customMessage',
  'branchSummary',
  'thinking',
  'unrecordedContext',
  'other',
]);
const timingBases = new Set([
  'pi-message-timestamps',
  'vscode-copilot-trace-spans',
  'copilot-usage-duration',
]);

function displayTiming(timing: CallTiming): CallTiming {
  if (timing.basis !== null && !timingBases.has(timing.basis))
    return { ...timing, basis: null, durationMs: null, effectiveOutputTokensPerSecond: null };
  if (
    (timing.durationMs === null) !== (timing.basis === null) ||
    (timing.durationMs === null && timing.effectiveOutputTokensPerSecond !== null) ||
    (timing.durationMs !== null && (timing.startedAtMs === null || timing.recordedAtMs === null))
  )
    throw new AnalysisValidationError('Invalid response timing');
  return timing;
}

// Keep raw counters, but never interpret a new policy as a familiar split or change.
function displayEconomics(value: CallEconomics): CallEconomics {
  const change = value.cacheRatioDiscontinuity;
  if (!cachePolicy(value.policyId)) {
    return {
      ...value,
      policyId: value.policyId ?? null,
      ...(value.cacheReadMeasured === undefined ? {} : { cacheReadMeasured: false }),
      usageCompleteness: 'unsupported',
      costCompleteness: 'unsupported',
      cacheWriteStatus: 'unsupported',
      promptTokens: null,
      cacheReadRatio: null,
      cacheWriteRatio: null,
      freshRatio: null,
      piPromptCost: null,
      cacheRatioDiscontinuity: null,
      // Older readers explain why a call has no policy. Preserve their diagnostic codes.
      explanationCodes:
        value.policyId === null &&
        value.usageCompleteness === 'unsupported' &&
        value.costCompleteness === 'unsupported'
          ? value.explanationCodes
          : ['unsupportedEconomicsPolicy'],
    };
  }
  if (
    change &&
    (!['drop', 'rise'].includes(change.direction) ||
      !['large', 'notable'].includes(change.magnitude) ||
      change.method !== 'adjacent-cache-read-share-v1')
  )
    return { ...value, cacheRatioDiscontinuity: null };
  return value;
}

function normalizeAnalysis(input: WireSessionAnalysis): SessionAnalysis {
  if (
    input.displayWeightUnit !== input.tokenAnalysis.chartUnit ||
    !['calculatedTokens', 'estimatedTokens', 'unavailable'].includes(input.displayWeightUnit)
  )
    throw new AnalysisValidationError('Invalid chart unit');
  assertCostSummary(input.session.costSummary);
  const ids = input.contextItems.map((item) => item.id);
  assertUnique(ids, 'context item ID');
  const itemIds = new Set(ids);
  let previous = 0;
  for (const turn of input.turns ?? []) {
    if (
      turn.firstCall <= previous ||
      turn.lastCall < turn.firstCall ||
      turn.lastCall > input.modelCalls.length ||
      (turn.promptItemId != null && !itemIds.has(turn.promptItemId)) ||
      (turn.promptIsTyped && turn.prompt === null)
    )
      throw new AnalysisValidationError('Invalid turn details');
    if (turn.summary) assertCostSummary(turn.summary.costSummary);
    previous = turn.lastCall;
  }
  const resolve = (indexes: number[], callIndex: number, field: string) => {
    if (!Array.isArray(indexes))
      throw new AnalysisValidationError(`Model call ${callIndex} has no ${field} list`);
    const result = Array.from(indexes, (position) => {
      if (!Number.isSafeInteger(position) || position < 0 || position >= ids.length)
        throw new AnalysisValidationError(
          `Model call ${callIndex} ${field} references an unknown item position`,
        );
      return ids[position];
    });
    assertUnique(result, `${field} item reference in call ${callIndex}`);
    return result;
  };
  const modelCalls = input.modelCalls
    .map(({ contextItemIndexes, addedItemIndexes, droppedItemIndexes, ...call }): ModelCall => ({
      ...call,
      contextItemIds: resolve(contextItemIndexes, call.index, 'contextItemIndexes'),
      addedItemIds: resolve(addedItemIndexes, call.index, 'addedItemIndexes'),
      droppedItemIds: resolve(droppedItemIndexes, call.index, 'droppedItemIndexes'),
      timing: displayTiming(call.timing),
      costAssessment: displayCost(call.costAssessment),
      economics: displayEconomics(call.economics),
    }))
    .sort((a, b) => a.index - b.index);
  const session = { ...input.session };
  if (session.callTimingBasis && !timingBases.has(session.callTimingBasis))
    delete session.callTimingBasis;
  return {
    ...input,
    session,
    modelCalls,
    contextItems: input.contextItems.map((item) => ({
      ...item,
      kind: KNOWN_KINDS.has(item.kind) ? item.kind : 'other',
      presence: [...item.presence],
      metadata: { ...item.metadata },
      tokenEstimates: item.tokenEstimates.map((estimate) =>
        ['complete', 'partial', 'unavailable'].includes(estimate.coverage)
          ? estimate
          : { ...estimate, coverage: 'unavailable' },
      ),
    })),
    compactions: [...input.compactions].sort(
      (a, b) => a.beforeModelCall - b.beforeModelCall || a.id.localeCompare(b.id),
    ),
    lineage: input.lineage
      .filter((edge) => edge.kind === 'frameworkCompaction')
      .sort((a, b) => a.to.localeCompare(b.to) || a.from.localeCompare(b.from)),
  };
}

export function indexAnalysis(input: WireSessionAnalysis): IndexedAnalysis {
  if (import.meta.env.DEV && typeof performance !== 'undefined')
    performance.mark('highwater-index-start');
  if (!record(input)) throw new AnalysisValidationError('Expected an analysis object');
  if (input.schemaVersion !== ANALYSIS_SCHEMA_VERSION)
    throw new AnalysisValidationError(
      `Unsupported analysis schema ${typeof input.schemaVersion === 'number' ? input.schemaVersion : '(invalid)'}`,
    );
  assertShape(input);
  const analysis = normalizeAnalysis(input);
  assertReconstruction(analysis);
  const indexed = validateAndIndexAnalysis(analysis);
  if (import.meta.env.DEV && typeof performance !== 'undefined') {
    performance.mark('highwater-index-end');
    performance.measure('highwater-index-analysis', 'highwater-index-start', 'highwater-index-end');
  }
  return indexed;
}
