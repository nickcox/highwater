import type { ContextItem, ContextItemKind, IndexedAnalysis } from '../types';

import { ITEM_COLOR_SLOT_COUNT, paletteList, type Palette } from '../theme/palettes';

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

// Linear sRGB to OKLab (https://bottosson.github.io/posts/oklab/).
export function oklab(hex: string) {
  const [r, g, b] = linearRGB(hex);
  const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b);
  const m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b);
  const s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b);
  return [
    0.21045426 * l + 0.79361779 * m - 0.00407205 * s,
    1.9779985 * l - 2.42859221 * m + 0.45059371 * s,
    0.02590404 * l + 0.78277177 * m - 0.80867577 * s,
  ];
}

// Stop rewarding distance at 0.14 so a stack need not alternate between two extremes.
// Use the closer of the two theme colours so switching themes never changes slots.
const preferredDistance = 0.14;
const distances = paletteList[0].items.map(() =>
  Array<number>(ITEM_COLOR_SLOT_COUNT).fill(preferredDistance),
);
for (const palette of paletteList) {
  const labs = palette.items.map(oklab);
  for (const [i, lab] of labs.entries()) {
    for (let j = 0; j < i; j++) {
      const distance = Math.hypot(...lab.map((value, k) => value - labs[j][k]));
      distances[i][j] = distances[j][i] = Math.min(distances[i][j], distance);
    }
    distances[i][i] = 0;
  }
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
    let fewest = Infinity;
    let bestDistance = -1;
    for (let step = 0; step < ITEM_COLOR_SLOT_COUNT; step += 1) {
      const color = (start + step) % ITEM_COLOR_SLOT_COUNT;
      const uses = used.get(color) ?? 0;
      if (uses > fewest) continue;
      let distance = preferredDistance;
      for (const neighbour of used.keys())
        distance = Math.min(distance, distances[color][neighbour]);
      if (uses < fewest || distance > bestDistance) {
        best = color;
        fewest = uses;
        bestDistance = distance;
      }
      if (uses === 0 && distance === preferredDistance) break;
    }
    colors.set(id, best);
  }
  return colors;
}

function linearRGB(hex: string) {
  return [1, 3, 5].map((offset) => {
    const component = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return component <= 0.03928 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
  });
}

function luminance(hex: string): number {
  const values = linearRGB(hex);
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

export function contrastRatio(foreground: string, background: string): number {
  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
}
