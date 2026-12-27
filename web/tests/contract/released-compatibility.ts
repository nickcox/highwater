import { expect } from 'vitest';
import type { WireSessionAnalysis } from '../../src/lib/types';

// Frozen from bb/v0.9.0 through bb/v1.2.0. Adding a label or policy to the
// current viewer does not change what those installed embeds accept.
const limitations = [
  'missingHistoricalSystemPrompt',
  'missingHistoricalToolDefinitions',
  'unrecordedRequestTransforms',
  'unknownOutputAccounting',
  'unknownCompactionPrompt',
  'unpairedCompactionSummary',
  'ambiguousPruningBoundary',
  'unsupportedContent',
  'storageGenerationSelection',
  'aggregatedCompactionUsage',
  'missingCompactionUsage',
  'projectedRequestBoundaries',
  'unrecordedHarnessCalls',
  'inferredUnsentHistory',
  'inferredContextReset',
  'unverifiedCompactionRetention',
  'unrenderedAttachments',
  'unrecordedRounds',
  'traceRecordsIncomplete',
  'traceRecordsUnavailable',
  'traceRecordsUnreadable',
  'subagentCallsNotShown',
  'repairedCompactionLink',
];
const policies = [
  'anthropic-messages-cache-v1',
  'github-copilot-messages-cache-v1',
  'github-copilot-responses-cache-v1',
  'openai-completions-cache-v1',
  'openai-responses-cache-read-v1',
  'openai-codex-responses-cache-read-v1',
];
const methods = [
  'modelTokenizer',
  'apiSerializationEstimate',
  'characterHeuristic',
  'reportedUsage',
  'unavailable',
];
const previews = ['text', 'toolCall', 'toolResult', 'summary', 'image', 'unavailable'];
const compactionRules = [
  null,
  'keptFromEntry',
  'recentExchange',
  'preservedSegment',
  'summaryOnly',
  'replacementHistory',
  'keptLastMessages',
  'inferredFromInput',
];

/** Check the wire values before the tolerant viewer substitutes fallbacks.
 * The contract's cost, timing and economics checks also enforce the released
 * rules on the round-tripped calls, including policy membership. */
export function assertReleasedCompatibility(raw: WireSessionAnalysis) {
  expect(raw.schemaVersion).toBe(1);
  expect(['calculatedTokens', 'estimatedTokens', 'unavailable']).toContain(raw.displayWeightUnit);
  // Released schema 1 embeds require these fields, including explicit nulls.
  for (const value of [
    raw.economics.cacheReadPromptTokens,
    ...raw.contextItems.map((item) => item.ageAtFinalModelCall),
  ]) {
    expect(value === null || (Number.isSafeInteger(value) && value >= 0)).toBe(true);
  }
  expect(Array.isArray(raw.economics.supportedPolicyIds)).toBe(true);
  for (const policy of raw.economics.supportedPolicyIds) expect(policies).toContain(policy);
  if (raw.reconstruction) {
    expect(raw.reconstruction.status).toBe('partial');
    for (const code of raw.reconstruction.explanationCodes) expect(limitations).toContain(code);
  }
  for (const item of raw.contextItems) {
    if (item.preview !== null) expect(previews).toContain(item.preview.kind);
    for (const estimate of item.tokenEstimates) {
      expect(methods).toContain(estimate.method);
      expect(['complete', 'partial', 'unavailable']).toContain(estimate.coverage);
    }
  }
  for (const turn of raw.turns ?? [])
    expect([null, 'completed', 'failed', 'interrupted', 'unfinished']).toContain(turn.status);
  for (const { details } of raw.compactions) {
    expect([null, 'manual', 'automatic']).toContain(details.trigger);
    expect(compactionRules).toContain(details.rule);
  }
  for (const edge of raw.lineage) expect(edge.kind).toBe('frameworkCompaction');
}
