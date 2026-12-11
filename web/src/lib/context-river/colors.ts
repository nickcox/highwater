import type { ContextItem, ContextItemKind, IndexedAnalysis } from '../types';

import { ITEM_COLOR_SLOT_COUNT, type Palette } from '../theme/palettes';

export function itemTypeColor(kind: ContextItemKind, palette: Palette): string {
  return palette.itemTypes[kind] ?? palette.itemTypes.other;
}

export function itemColor(
  indexed: Pick<IndexedAnalysis, 'itemColorSlotById'>,
  id: string,
  palette: Palette,
): string {
  return palette.items[indexed.itemColorSlotById.get(id) ?? 0] ?? palette.items[0];
}

export function textColorOn(fill: string): string {
  return contrastRatio('#11171c', fill) >= contrastRatio('#ffffff', fill) ? '#11171c' : '#ffffff';
}

function paletteStart(id: string): number {
  let hash = 2_166_136_261;
  for (const character of id) {
    hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 16_777_619);
  }
  return (hash >>> 0) % ITEM_COLOR_SLOT_COUNT;
}

/** First-appearance order keeps new items from recolouring earlier ones. Two items can still
 * become neighbours after an intervening item leaves, so their colours may need to change.
 */
export function assignItemColorSlots(
  items: readonly Pick<ContextItem, 'id' | 'firstModelCall'>[],
  orderedItemIds: readonly string[],
  orderedItemIdsByCall: ReadonlyMap<number, readonly string[]>,
  takesPlaceOf: ReadonlyMap<string, string>,
): Map<string, number> {
  const rank = new Map(orderedItemIds.map((id, index) => [id, index]));
  const count = orderedItemIds.length;
  const pairs = new Set<number>();
  for (const ids of orderedItemIdsByCall.values()) {
    for (let index = 1; index < ids.length; index += 1) {
      const below = rank.get(ids[index - 1]!);
      const above = rank.get(ids[index]!);
      if (below !== undefined && above !== undefined)
        pairs.add(Math.min(below, above) * count + Math.max(below, above));
    }
  }
  const neighbours = new Map<string, string[]>();
  for (const pair of pairs) {
    const [low, high] = [orderedItemIds[Math.floor(pair / count)]!, orderedItemIds[pair % count]!];
    for (const [id, other] of [
      [low, high],
      [high, low],
    ]) {
      const list = neighbours.get(id);
      if (list) list.push(other);
      else neighbours.set(id, [other]);
    }
  }

  const colors = new Map<string, number>();
  const order = [...items].sort(
    (left, right) =>
      left.firstModelCall - right.firstModelCall ||
      (rank.get(left.id) ?? 0) - (rank.get(right.id) ?? 0),
  );
  for (const { id } of order) {
    const inherited = colors.get(takesPlaceOf.get(id) ?? '');
    if (inherited !== undefined) {
      colors.set(id, inherited);
      continue;
    }
    const used = new Map<number, number>();
    for (const neighbour of neighbours.get(id) ?? []) {
      const color = colors.get(neighbour);
      if (color !== undefined) used.set(color, (used.get(color) ?? 0) + 1);
    }
    const start = paletteStart(id);
    let best = start;
    for (let step = 0, fewest = Infinity; step < ITEM_COLOR_SLOT_COUNT && fewest > 0; step += 1) {
      const color = (start + step) % ITEM_COLOR_SLOT_COUNT;
      const uses = used.get(color) ?? 0;
      if (uses < fewest) [best, fewest] = [color, uses];
    }
    colors.set(id, best);
  }
  return colors;
}

function luminance(hex: string): number {
  const values = [1, 3, 5].map((offset) => {
    const component = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return component <= 0.03928 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

export function contrastRatio(foreground: string, background: string): number {
  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
}
