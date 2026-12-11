import { createHash, type Hash } from 'node:crypto';
import { indexTestAnalysis } from './testing/wire-analysis';
import { expect, it } from 'vitest';
import { projectCallComposition, projectCumulativeComposition } from './composition';
import { compositionScenario } from './testing/composition-scenarios';
import { sessionScenario, type SessionScenario } from './testing/session-scenarios';
import type { SessionAnalysis } from './types';
import { palettes } from './theme/palettes';
import { latestCompactionForSummary } from './compaction';

const scenarios: SessionScenario[] = [
  'empty',
  'singleCall',
  'longSession',
  'partialGeometry',
  'unavailableGeometry',
  'terminalCompaction',
  'terminalSummaryOnly',
  'labelStress',
  'multipleToolsMissingMetadata',
];

// Pinned digests of each scenario's indexed analysis and Composition projections, so a change
// that alters any of them fails here. When one changes on purpose, update it and say why in the
// commit message.
const scenarioDigests: Record<SessionScenario, string> = {
  empty: '98bfa2def8ee32669759601137f72d95b75276eeb61e6e31a9f964b708baa961',
  singleCall: '1273931e37cc4d212240d63a84bedaed5488248523556481094d3b5d48106f39',
  longSession: '308fc9a4d078cefeacd051ad96733e0bca5bc808d33d5fe107227405f27f9d20',
  partialGeometry: '6b6ab031affb6b960cfcc58e7f1329c8f776990dfb0abdc4ab46069971ac77ec',
  unavailableGeometry: '5f416354dee1bbb3111fcecb0358a1b6d3c0a86e846ec73b41b9699a04609057',
  terminalCompaction: '945633c81d1e2bbc137331db33a84225ba8f462cc2924bf137aded521b60424f',
  terminalSummaryOnly: '8f1543c39fad38fd875339512cda066caf0a2421653bbb39f887ce509aef062d',
  labelStress: '0da986863ebacc1686b24e2225f8be651a7b994553259eeabc53e7f01c73bba9',
  multipleToolsMissingMetadata: '529054152dec1327a7bb772d0d0fde339dcb1d63b3cb81e44b23a4cbeb04305a',
};

const fixtures = [
  ...scenarios.map((name) => ({
    name,
    input: sessionScenario(name),
    expected: scenarioDigests[name],
  })),
  {
    name: 'composition220',
    input: compositionScenario(220),
    expected: '181a77a2f0ccb6978af239fb77fe8af97d6796149c62cf4f8a9b7c25f7904baf',
  },
  {
    name: 'composition220Zero',
    input: compositionScenario(220, true),
    expected: '0c9a23235b2ed64da3d4fd1c3e4c37559ab769caa3d6eb76e198a3d5db5e7b9b',
  },
];

// Capture values and iteration order of every consumer-facing index, not just the envelope.
function serialize(value: unknown): string {
  return JSON.stringify(value, (_key, entry) => {
    if (entry instanceof Map) return { map: [...entry] };
    if (entry instanceof Set) return { set: [...entry] };
    return entry;
  });
}

function updateParityHash(input: SessionAnalysis, hash: Hash): void {
  const indexed = indexTestAnalysis(input);
  // Compare the new stable slots in the original Dark-colour representation. This keeps the
  // pinned digests checking that assignment, index order and geometry have not changed.
  const legacyIndexed = Object.fromEntries(
    Object.entries(indexed).flatMap(([key, value]): [string, unknown][] => {
      // Keep checking the old summary lookup against the pinned hash as well as the full lists.
      if (key === 'compactionsBySummaryId') {
        return [
          [
            'compactionBySummaryId',
            new Map(
              [...indexed.compactionsBySummaryId.keys()].map((id) => [
                id,
                latestCompactionForSummary(indexed, id),
              ]),
            ),
          ],
          [key, value],
        ];
      }
      if (key === 'itemColorSlotById') {
        return [
          [
            'itemColorById',
            new Map(
              [...indexed.itemColorSlotById].map(([id, slot]) => [id, palettes.dark.items[slot]]),
            ),
          ],
        ];
      }
      return [[key, value]];
    }),
  );
  hash.update(serialize(legacyIndexed));
  hash.update(serialize(projectCumulativeComposition(indexed, null)));
  for (const call of indexed.analysis.modelCalls) {
    hash.update(serialize(projectCallComposition(indexed, call.index)));
    hash.update(serialize(projectCumulativeComposition(indexed, call.index)));
  }
}

it.each(fixtures)(
  'matches the pinned digest of indexes and projections: $name',
  ({ input, expected }) => {
    const hash = createHash('sha256');
    updateParityHash(input, hash);
    expect(hash.digest('hex')).toBe(expected);
  },
);
