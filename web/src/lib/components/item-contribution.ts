import type { IndexedAnalysis, ModelCall } from '../types';
import { formatInteger, formatPercent } from '../context-river/format';

export function callChanges(indexed: IndexedAnalysis, call: ModelCall | null) {
  const calls = indexed.analysis.modelCalls;
  const position = call ? calls.findIndex((value) => value.index === call.index) : -1;
  return {
    added: changeTokens(indexed, call?.addedItemIds ?? [], call),
    dropped: changeTokens(indexed, call?.droppedItemIds ?? [], calls[position - 1] ?? null),
  };
}

export function changeTokens(
  indexed: IndexedAnalysis,
  ids: readonly string[],
  baseline: ModelCall | null,
) {
  const items = new Map<string, { tokens: number | null; partial: boolean }>();
  let total = 0;
  let completeTotal = 0;
  let complete = true;
  for (const id of ids) {
    const estimate = baseline?.tokenizationProfileId
      ? indexed.itemById
          .get(id)
          ?.tokenEstimates.find((value) => value.profileId === baseline.tokenizationProfileId)
      : undefined;
    const tokens = estimate?.coverage === 'unavailable' ? null : (estimate?.tokens ?? null);
    const partial = tokens === null || estimate?.coverage !== 'complete';
    if (partial) complete = false;
    else completeTotal += tokens;
    total += tokens ?? 0;
    items.set(id, { tokens, partial });
  }
  return {
    baseline,
    items,
    total: Number.isSafeInteger(total) ? total : null,
    complete,
    // Partial estimates count towards the overview subtotal, not the inspector denominator.
    completeTotalOverflowed: !Number.isSafeInteger(completeTotal),
  };
}

export function itemContributions(
  { baseline, items, total, complete, completeTotalOverflowed }: ReturnType<typeof changeTokens>,
  kind: 'added' | 'dropped',
) {
  return new Map(
    Array.from(items, ([id, { tokens, partial }]) => {
      const share =
        complete && total !== null && total > 0 && tokens !== null ? tokens / total : null;
      const count =
        tokens === null
          ? 'Token estimate unknown'
          : `${partial ? 'Partial estimate' : 'Estimated'} ${formatInteger(tokens)} tokens`;
      const reason =
        tokens === null
          ? 'item estimate unavailable'
          : completeTotalOverflowed
            ? `${kind} token total exceeds supported numeric range`
            : !complete
              ? `${kind} token total incomplete or unavailable`
              : `${kind} token total is zero`;
      const detail =
        share === null
          ? `${count}; share unavailable${baseline ? ` for call ${baseline.index} (${reason})` : ' (no previous call)'}`
          : `${count}; ${formatPercent(share)} of estimated ${kind} tokens (call ${baseline!.index})`;
      return [id, { share, detail }] as const;
    }),
  );
}

/** Order item IDs by estimated tokens, largest first; unknown sizes last, otherwise stable. */
export function largestFirst(
  ids: readonly string[],
  items: ReadonlyMap<string, { tokens: number | null }>,
): string[] {
  return ids
    .map((id, position) => ({ id, position, tokens: items.get(id)?.tokens ?? null }))
    .sort(
      (left, right) => (right.tokens ?? -1) - (left.tokens ?? -1) || left.position - right.position,
    )
    .map((entry) => entry.id);
}
