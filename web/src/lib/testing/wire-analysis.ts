import { indexAnalysis } from '../analysis';
import type {
  IndexedAnalysis,
  SessionAnalysis,
  WireModelCall,
  WireSessionAnalysis,
} from '../types';

/** Unknown IDs become -1 so the production validator reports the broken reference. */
export function toWireAnalysis(
  analysis: SessionAnalysis | WireSessionAnalysis,
): WireSessionAnalysis {
  const positions = new Map(analysis.contextItems.map((item, position) => [item.id, position]));
  const toPositions = (ids: string[]) => ids.map((id) => positions.get(id) ?? -1);
  const wireFields: Record<string, string> = {
    contextItemIds: 'contextItemIndexes',
    addedItemIds: 'addedItemIndexes',
    droppedItemIds: 'droppedItemIndexes',
  };
  return {
    ...analysis,
    modelCalls: analysis.modelCalls.map(
      (call) =>
        Object.fromEntries(
          Object.entries(call).map(([key, value]) =>
            key in wireFields ? [wireFields[key], toPositions(value as string[])] : [key, value],
          ),
        ) as unknown as WireModelCall,
    ),
  };
}

/** A custom prototype bypasses Testing Library's deep $state proxy; large fixtures otherwise
 * pay for reactive reads that the app does not make.
 */
class TestIndexedAnalysis {}

export function indexTestAnalysis(
  analysis: SessionAnalysis | WireSessionAnalysis,
): IndexedAnalysis {
  return Object.assign(new TestIndexedAnalysis(), indexAnalysis(toWireAnalysis(analysis)));
}
