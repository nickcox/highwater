import { createHash, type Hash } from 'node:crypto';
import { indexTestAnalysis } from './testing/wire-analysis';
import { expect, it } from 'vitest';
import { projectCallComposition, projectCumulativeComposition } from './composition';
import { compositionScenario } from './testing/composition-scenarios';
import { sessionScenario, type SessionScenario } from './testing/session-scenarios';
import type { SessionAnalysis } from './types';
import { palettes } from './theme/palettes';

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
  singleCall: 'acf5845201ed64ea19429cb4befeed0249fd189363a3f981e106db6ce3917f8b',
  longSession: '087cf3f8f151a50dc8cd5c9b8460f887df5a0b28f14a14b046778a92cc81c6eb',
  partialGeometry: '5abc9b568df2fad4bedf501c7bb11551ee779dc281901ea2eea7ddfd17f38d34',
  unavailableGeometry: '5f416354dee1bbb3111fcecb0358a1b6d3c0a86e846ec73b41b9699a04609057',
  terminalCompaction: 'a381ac4a217fb59084b343bae419b78383b7762d867dc13601a58a03d76a5106',
  terminalSummaryOnly: '8f1543c39fad38fd875339512cda066caf0a2421653bbb39f887ce509aef062d',
  labelStress: '5953f14b4ef11dd319ecd17f0103c2e0e423b1a3bc10c857cc18b236f17e3b2b',
  multipleToolsMissingMetadata: 'c430aa7778eb04fc66e06def5e79e9452eb56acf19c4a90a0140643956c845f5',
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
    expected: '6ee44865fbdad5e5ff22892624a2764773be3e94068e39d93286ce13ed08700b',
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
    Object.entries(indexed).map(([key, value]) =>
      key === 'itemColorSlotById'
        ? [
            'itemColorById',
            new Map(
              [...indexed.itemColorSlotById].map(([id, slot]) => [id, palettes.dark.items[slot]]),
            ),
          ]
        : [key, value],
    ),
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
