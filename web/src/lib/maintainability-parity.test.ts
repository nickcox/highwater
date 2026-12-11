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
  singleCall: '4e5dad70a7210601ead610f288d33806e3bbffe9d3117207aae2970434870b8e',
  longSession: 'aa48a73540f54ad377db8f77449b1ef15c9e548186341af18ae97a94f65aa2a9',
  partialGeometry: '8f7b55b05a07ced139a9d60de20d5206efe6c18261aea58e915a5e3a117a3318',
  unavailableGeometry: '46541eb06b9a9cf60a6924d1d52552e8c5ab4eda07dd365adb21ebd778204950',
  terminalCompaction: '46d04b77a4965d984e50cd5868f73804913f7993cf3080ce9282d3bb11d89f36',
  terminalSummaryOnly: '8f1543c39fad38fd875339512cda066caf0a2421653bbb39f887ce509aef062d',
  labelStress: '977b1efa044f44c2e23d679cd6f736b9d6ed24e4921e8212829419bf259e4966',
  multipleToolsMissingMetadata: 'da0ad292771327d3e2fa31f1961321a35c16d04927c5f2bfe6dad6e7a0ce61f6',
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
    expected: 'de2c5b9a563468d91715a39598a603b58ef53b64d85acb6adade17b60ea03fd5',
  },
  {
    name: 'composition220Zero',
    input: compositionScenario(220, true),
    expected: 'af94c75a62210f931ae79f7823cac167ac4e4e2be090e801dc08bf3bb8bfcba3',
  },
];

// Capture values and iteration order of every consumer-facing index, not just the envelope.
function serialize(
  value: unknown,
  modelCalls?: ReadonlySet<SessionAnalysis['modelCalls'][number]>,
): string {
  return JSON.stringify(value, (_key, entry) => {
    if (entry instanceof Map) return { map: [...entry] };
    if (entry instanceof Set) return { set: [...entry] };
    // Wire conversion can reorder call properties, but not the items they refer to.
    if (modelCalls?.has(entry))
      return Object.fromEntries(
        Object.keys(entry)
          .sort()
          .map((key) => [key, entry[key]]),
      );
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
  hash.update(serialize(legacyIndexed, new Set(indexed.analysis.modelCalls)));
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
