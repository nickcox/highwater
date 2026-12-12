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
  singleCall: '8a046ccb1d6a091399b7700fab1b7115cbd8097a852e3a7679d86313701625b6',
  longSession: '983cb7007c0224368bdf04c18581a2318bf63191d40994e450cf7413ea0b975d',
  partialGeometry: '082f08fdcd398d29eb1e36005a1724944f3d3428f80fecf76b10070048c6a22b',
  unavailableGeometry: 'ecdc8f7566968565893636a8953c7d8d45535d4a8c5e774efe52f8470513e9fc',
  terminalCompaction: '916557456392d1ac44d28f6d7fd5fc3594954f78c5bc6dd9ca7198324e47c377',
  terminalSummaryOnly: 'e07d02b42ac0b245115f89b13d3840a247d42696a0792a7e801b4028c9dd45a3',
  labelStress: '5394664d86e6d7a8802120d24a8f43cf581b15b4ab358853cb46463ba2ad331f',
  multipleToolsMissingMetadata: '45293844e02dce35f4d3ee9c26d433576d2a09102ed3d44c40caa375712a255e',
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
    expected: 'fb971e8b8c233f719b301889308283f5883b534e20f4fd029956c22f8ec051ca',
  },
  {
    name: 'composition220Zero',
    input: compositionScenario(220, true),
    expected: 'a99912e46c3426d63b6ea8ad2feaff214cd026a3873249da89c7a747a179128a',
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
