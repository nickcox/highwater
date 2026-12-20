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

// If a digest changes on purpose, explain which indexed value or projection changed in the commit.
const scenarioDigests: Record<SessionScenario, string> = {
  empty: '87a1fcd0f12826eda9a0d4ffcc3358c01becd3e7a3d0321b9a2eab3cecc29f46',
  singleCall: '39e58699b7aabba923db3d09b459d7ead967e59436e53f8d4d0659bda708bd71',
  longSession: '579b610ff2c8946ac71192db9d4726786565d0ea64db70d2fa0aaebbe9e2b5ae',
  partialGeometry: '7aa1848298bf71d1d326c8a18db2f217a794385af71b44e1137af88fe3bc544a',
  unavailableGeometry: 'cd8546f7e5f66b79131704c61b87decac661e29f6f39923eea80d4d5af8f19e0',
  terminalCompaction: '70f23b410bb65e9963d628c5a6fa522c93c7dbf229975bf13ba5fc75b8e16f0d',
  terminalSummaryOnly: '60313c2b2c5f925bb0dba44758e3cd283d983e36deb1b652d00aec7ed0c075ce',
  labelStress: 'eb9e547ad78315d4dbe8eb6bd6e994a7690ef9e3625c5ce48978f1f68aabd265',
  multipleToolsMissingMetadata: '5109abedc12be7ee50c749533936895d7865442d8c8a0977ab68332955331c85',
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
    expected: 'c07a0536cfa65105065ee1026927747dde3c4e41d9bd6a8beb55d7c256a1ed24',
  },
  {
    name: 'composition220Zero',
    input: compositionScenario(220, true),
    expected: '3e79a25e5f4c856bb548306b55ea25032721569da6ee5ca0a0a51ec0e497319b',
  },
];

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
  // Use Dark palette colours for the hashes that predate palette slots.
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
