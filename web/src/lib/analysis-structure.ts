import type {
  CompactionEvent,
  ContextItem,
  IndexedAnalysis,
  LineageEdge,
  SessionAnalysis,
} from './types';
import { stableItemOrder } from './analysis-ordering';
import { assignItemColorSlots } from './context-river/colors';
import { itemVersions } from './item-versions';
import { AnalysisValidationError, assertUnique } from './analysis-validation';
import { assertCompactionDetails } from './compaction-details';

function addToMap<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const values = map.get(key);
  if (values) values.push(value);
  else map.set(key, [value]);
}

function checkItem(item: ContextItem, lastCall: number, summary: boolean, terminal: boolean) {
  const { preview } = item;
  if (
    preview &&
    ([...preview.text].length > 160 ||
      (preview.expandedText !== undefined &&
        (preview.expandedTruncated === undefined || [...preview.expandedText].length > 640)))
  )
    throw new AnalysisValidationError(`Item ${item.id} has an invalid preview`);
  assertUnique(
    item.tokenEstimates.map((e) => e.profileId),
    `token estimate profile for item ${item.id}`,
  );
  // A checkpoint can be replaced before any recorded call uses it.
  if (!item.presence.length) {
    if (!summary || item.firstModelCall !== 0 || item.lastModelCall !== 0)
      throw new AnalysisValidationError(`Item ${item.id} has no presence ranges`);
    return;
  }
  if (
    terminal ||
    item.firstModelCall < 1 ||
    item.lastModelCall < item.firstModelCall ||
    item.lastModelCall > lastCall
  )
    throw new AnalysisValidationError(`Item ${item.id} has an invalid lifetime`);
  let previousEnd = 0;
  for (const range of item.presence) {
    if (
      range.startCall <= previousEnd ||
      range.startCall > range.endCall ||
      range.endCall > lastCall
    )
      throw new AnalysisValidationError(`Item ${item.id} has an invalid presence range`);
    previousEnd = range.endCall;
  }
}

export function validateAndIndexAnalysis(analysis: SessionAnalysis): IndexedAnalysis {
  const itemById = new Map(analysis.contextItems.map((item) => [item.id, item]));
  const callByIndex = new Map(analysis.modelCalls.map((call) => [call.index, call]));
  const lastCall = analysis.modelCalls.length;
  if (callByIndex.size !== lastCall)
    throw new AnalysisValidationError('Duplicate model-call index');
  const terminalBoundary = lastCall + 1;
  const callIndexes = new Set(callByIndex.keys());
  const compactionById = new Map<string, CompactionEvent>();
  const compactionsBySummaryId = new Map<string, CompactionEvent[]>();
  const compactionBySourceId = new Map<string, CompactionEvent[]>();
  const compactionsByRetainedId = new Map<string, CompactionEvent[]>();
  for (const compaction of analysis.compactions) {
    if (compactionById.has(compaction.id))
      throw new AnalysisValidationError(`Duplicate compaction ID ${compaction.id}`);
    if (compaction.beforeModelCall < 1 || compaction.beforeModelCall > terminalBoundary)
      throw new AnalysisValidationError(`Compaction ${compaction.id} has an invalid call boundary`);
    assertCompactionDetails(compaction, callIndexes);
    for (const id of [
      compaction.summaryItemId,
      ...compaction.sourceItemIds,
      ...compaction.retainedItemIds,
    ])
      if (!itemById.has(id))
        throw new AnalysisValidationError(
          `Compaction ${compaction.id} references unknown item ${id}`,
        );
    compactionById.set(compaction.id, compaction);
    addToMap(compactionsBySummaryId, compaction.summaryItemId, compaction);
    for (const id of compaction.sourceItemIds) addToMap(compactionBySourceId, id, compaction);
    for (const id of compaction.retainedItemIds) addToMap(compactionsByRetainedId, id, compaction);
  }
  assertUnique(
    analysis.lineage.map(({ from, to }) => JSON.stringify([from, to])),
    'lineage edge',
  );
  const outgoingLineage = new Map<string, LineageEdge[]>();
  const incomingLineage = new Map<string, LineageEdge[]>();
  for (const edge of analysis.lineage) {
    if (!itemById.has(edge.from) || !itemById.has(edge.to))
      throw new AnalysisValidationError(
        `Lineage references missing item ${edge.from} → ${edge.to}`,
      );
    addToMap(outgoingLineage, edge.from, edge);
    addToMap(incomingLineage, edge.to, edge);
  }
  const itemEstimateByProfile: IndexedAnalysis['itemEstimateByProfile'] = new Map();
  for (const item of analysis.contextItems) {
    const summaries = compactionsBySummaryId.get(item.id) ?? [];
    checkItem(
      item,
      lastCall,
      summaries.length > 0,
      summaries.some((c) => c.beforeModelCall === terminalBoundary),
    );
    itemEstimateByProfile.set(
      item.id,
      new Map(item.tokenEstimates.map((estimate) => [estimate.profileId, estimate])),
    );
  }
  const contextSetByCall = new Map<number, Set<string>>();
  for (const call of analysis.modelCalls) {
    contextSetByCall.set(call.index, new Set(call.contextItemIds));
    if (analysis.displayWeightUnit === 'unavailable') continue;
    if (call.tokenizationProfileId === null)
      throw new AnalysisValidationError(`Call ${call.index} has no tokenization profile`);
    for (const id of call.contextItemIds)
      if (itemEstimateByProfile.get(id)?.get(call.tokenizationProfileId)?.tokens == null)
        throw new AnalysisValidationError(`Call ${call.index} is missing a token weight for ${id}`);
  }
  const { orderedItemIds, takesPlaceOf } = stableItemOrder(analysis);
  const rank = new Map(orderedItemIds.map((id, index) => [id, index]));
  const orderedItemIdsByCall = new Map(
    analysis.modelCalls.map((call) => [
      call.index,
      [...call.contextItemIds].sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0)),
    ]),
  );
  return {
    analysis,
    itemById,
    callByIndex,
    outgoingLineage,
    incomingLineage,
    compactionById,
    compactionsBySummaryId,
    compactionBySourceId,
    compactionsByRetainedId,
    itemEstimateByProfile,
    contextSetByCall,
    orderedItemIdsByCall,
    itemColorSlotById: assignItemColorSlots(
      analysis.contextItems,
      orderedItemIds,
      orderedItemIdsByCall,
      takesPlaceOf,
    ),
    versionByItemId: itemVersions(analysis.contextItems),
  };
}
