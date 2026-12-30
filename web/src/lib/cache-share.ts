import { cachePolicy } from './economics-policy';
import { formatRatioPercent } from './context-river/format';
import type { ModelCall } from './types';

export function hasMeasuredReads(call: ModelCall, source: string) {
  // Older Pi and Claude Code readers kept absent counters distinct from zero.
  return (
    call.economics.cacheReadMeasured ??
    ((call.usage.cacheRead ?? 0) > 0 || source === 'pi' || source === 'claude-code')
  );
}

export function measuredShare(call: ModelCall | null | undefined, source: string) {
  if (!call || call.usage.placeholder || !hasMeasuredReads(call, source)) return null;
  const { cacheReadRatio, promptTokens, usageCompleteness, policyId } = call.economics;
  const reads = call.usage.cacheRead;
  if (
    !cachePolicy(policyId) ||
    usageCompleteness !== 'complete' ||
    !promptTokens ||
    promptTokens < 0 ||
    cacheReadRatio == null ||
    !Number.isFinite(cacheReadRatio) ||
    reads == null ||
    reads < 0 ||
    reads > promptTokens ||
    (reads === 0) !== (cacheReadRatio === 0)
  )
    return null;
  return { ratio: cacheReadRatio, reads, prompt: promptTokens };
}

export function comparableChange(
  call: ModelCall | null,
  source: string,
  byIndex: ReadonlyMap<number, ModelCall>,
) {
  const event = call?.economics.cacheRatioDiscontinuity;
  return event &&
    measuredShare(call, source) &&
    measuredShare(byIndex.get(event.previousCallIndex), source)
    ? event
    : null;
}

export function comparisonPercent(ratio: number) {
  return ratio > 0 && ratio < 0.0005 ? '<0.1%' : formatRatioPercent(ratio);
}
