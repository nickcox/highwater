import type { CompactionEvent, IndexedAnalysis } from './types';

export function compactionMarkerCall(compaction: CompactionEvent): number | null {
  const own = compaction.details.summaryCall;
  return own !== null && own === compaction.beforeModelCall - 1 ? own : null;
}

export function compactionSource(indexed: IndexedAnalysis, compaction: CompactionEvent) {
  const own = compactionMarkerCall(compaction);
  const context = own === null ? undefined : indexed.contextSetByCall.get(own);
  // Pi's separate compaction call reads only its own input, so source items end a call earlier.
  const separateCall =
    context && !compaction.sourceItemIds.some((id) => context.has(id)) ? own : null;
  return { endCall: (separateCall ?? compaction.beforeModelCall) - 1, separateCall };
}

export function latestCompactionForSummary(indexed: IndexedAnalysis, itemId: string) {
  const events = indexed.compactionsBySummaryId.get(itemId);
  return events?.[events.length - 1] ?? null;
}
