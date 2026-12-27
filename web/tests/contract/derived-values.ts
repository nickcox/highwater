import { expect } from 'vitest';
import type { SessionAnalysis } from '../../src/lib/types';
import { assertEconomicsSummary } from './economics-validation';
import { assertCostAssessment, assertCostSummary } from './cost-validation';
import { assertCallTiming } from './timing-validation';

export function assertDerivedValues(analysis: SessionAnalysis) {
  const { modelCalls, session } = analysis;
  assertEconomicsSummary(analysis.economics, modelCalls);
  for (const key of ['usageCompleteness', 'costCompleteness'] as const) {
    const counts = { complete: 0, partial: 0, missing: 0, unsupported: 0 };
    for (const call of modelCalls) counts[call.economics[key]]++;
    expect(analysis.economics[key]).toEqual(counts);
  }
  // Some readers also include prompts without a per-call policy. When the
  // measured calls account for all eligible prompts we can check both sums.
  const measured = modelCalls.filter((call) => call.economics.cacheReadMeasured);
  const summary = analysis.economics;
  expect(measured.length).toBeLessThanOrEqual(summary.cacheReadEligibleCalls);
  if (measured.length && measured.length === summary.cacheReadEligibleCalls) {
    const prompts = measured.reduce((sum, c) => sum + BigInt(c.economics.promptTokens!), 0n);
    const reads = measured.reduce((sum, c) => sum + BigInt(c.usage.cacheRead!), 0n);
    const overflow =
      prompts > BigInt(Number.MAX_SAFE_INTEGER) || reads > BigInt(Number.MAX_SAFE_INTEGER);
    expect(summary.cacheReadPromptTokens).toBe(overflow ? null : Number(prompts));
    expect(summary.cacheReadTokens).toBe(overflow ? null : Number(reads));
  }
  assertCostSummary(session.costSummary);
  for (const turn of analysis.turns ?? [])
    if (turn.summary) assertCostSummary(turn.summary.costSummary);
  if (!session.reportedUsageCoverage.recordedCalls) expect(session.reportedPromptTokens).toBeNull();
  if (!session.reportedCostCoverage.recordedCalls) expect(session.reportedCostTotal).toBeNull();
  for (const call of modelCalls) {
    assertCostAssessment(call);
    assertCallTiming(call, session.callTimingBasis);
  }
  assertTransitions(analysis);
}

/** Reconstruct membership from ranges independently of the wire positions. */
export function assertTransitions(analysis: SessionAnalysis) {
  const { modelCalls } = analysis;
  const members = modelCalls.map(() => new Set<string>());
  for (const item of analysis.contextItems) {
    let count = 0;
    for (const { startCall, endCall } of item.presence) {
      for (let i = startCall; i <= endCall; i++) {
        members[i - 1].add(item.id);
        count++;
      }
    }
    expect(item.presenceCallCount).toBe(count);
    expect(item.firstModelCall).toBe(item.presence[0]?.startCall ?? 0);
    expect(item.lastModelCall).toBe(item.presence[item.presence.length - 1]?.endCall ?? 0);
  }
  let previous = new Set<string>();
  for (const call of modelCalls) {
    const current = new Set(call.contextItemIds);
    expect(current, `Call ${call.index} membership`).toEqual(members[call.index - 1]);
    const added = [...current].filter((id) => !previous.has(id));
    const dropped = [...previous].filter((id) => !current.has(id));
    expect(call.addedItemIds).toEqual(added);
    expect(call.droppedItemIds).toEqual(dropped);
    expect(call.transitionItemCounts).toEqual({
      added: added.length,
      retained: current.size - added.length,
      dropped: dropped.length,
    });
    previous = current;
  }
}
