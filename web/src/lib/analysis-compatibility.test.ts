import { expect, it } from 'vitest';
import oldest from '../../tests/compat/v0.9.0.json';
import previous from '../../tests/compat/v1.2.0.json';
import { AnalysisValidationError, indexAnalysis } from './analysis';
import type { WireSessionAnalysis } from './types';
import { measuredShare } from './cache-share';
import { describeTokenDiagnostic } from './diagnostics';
import { describeEconomicsCode } from './economics';
import { estimateMethodLabel } from './token-estimate';
import system from '../../../fixtures/analysis/system-context.json';

it('rejects duplicate supported edges before publishing the River index', () => {
  const input = structuredClone(system) as WireSessionAnalysis;
  input.lineage.push({ ...input.lineage[0] });
  expect(() => indexAnalysis(input)).toThrow(AnalysisValidationError);
});

it.each(['\ud800', '\udfff', 'start\ud800end'])('rejects malformed UTF-16 item IDs %#', (value) => {
  const input = structuredClone(previous) as WireSessionAnalysis;
  input.contextItems[0].id = value;
  expect(() => indexAnalysis(input)).toThrow(AnalysisValidationError);
});

it('accepts paired surrogates in IDs', () => {
  const input = structuredClone(previous) as WireSessionAnalysis;
  input.contextItems[0].id = 'item-🪶';
  expect(indexAnalysis(input).itemById.has('item-🪶')).toBe(true);
});

it('keeps legacy Pi measured zero without guessing for readers that default missing counters', () => {
  const { analysis } = indexAnalysis(structuredClone(oldest) as WireSessionAnalysis);
  expect(analysis.userTurnStats).toBeUndefined();
  const call = analysis.modelCalls[1];
  expect(call.economics.cacheReadMeasured).toBeUndefined();
  expect(measuredShare(call, analysis.session.source)?.ratio).toBe(0);
  expect(measuredShare(call, 'codex')).toBeNull();
});

it.each(['toString', '__proto__', 'constructor'])('never interprets %s as a known code', (code) => {
  expect(describeTokenDiagnostic(code)).toBeNull();
  expect(describeEconomicsCode(code)).toBeNull();
  expect(estimateMethodLabel(code)).toContain('Unavailable');
  const input = structuredClone(previous) as WireSessionAnalysis;
  input.modelCalls[2].economics.cacheRatioDiscontinuity!.direction = code as never;
  input.lineage.push({
    kind: code as never,
    from: input.contextItems[0].id,
    to: input.contextItems[1].id,
  });
  const indexed = indexAnalysis(input);
  expect(indexed.outgoingLineage.size).toBe(0);
  expect(indexed.analysis.modelCalls[2].economics.cacheRatioDiscontinuity).toBeNull();
});

it.each([null, undefined, 42, [], { schemaVersion: { toString: false } }])(
  'rejects malformed envelope %# with a validation error',
  (value) => {
    expect(() => indexAnalysis(value as unknown as WireSessionAnalysis)).toThrow(
      AnalysisValidationError,
    );
  },
);

it('sorts a valid out-of-order payload without changing the original', () => {
  const input = structuredClone(previous) as WireSessionAnalysis;
  input.modelCalls.reverse();
  const indexed = indexAnalysis(input);
  expect(indexed.analysis.modelCalls.map((c) => c.index)).toEqual(
    previous.modelCalls.map((c) => c.index),
  );
  expect(input.modelCalls[0].index).toBe(previous.modelCalls.length);
});

it.each([oldest, previous])('indexes released payload #%# without mutation', (sample) => {
  const input = structuredClone(sample) as WireSessionAnalysis;
  expect(indexAnalysis(input).callByIndex.size).toBe(sample.modelCalls.length);
  expect(input).toEqual(sample);
});

it.each<[string, (a: WireSessionAnalysis) => void]>([
  ['items', (a) => Object.assign(a, { contextItems: {} })],
  [
    'statistics call',
    (a) => {
      const row = { count: 1, average: 1, median: 1, p90: 1, maxFirstCall: 999 };
      a.userTurnStats = { calls: row, costUsd: row, elapsedMs: row, estimatedTimes: 0 };
    },
  ],
  ['invalid date', (a) => (a.modelCalls[0].timing.startedAtMs = Number.MAX_SAFE_INTEGER)],
  ['ratio', (a) => (a.modelCalls[0].economics.freshRatio = 1.5)],
  ['profile code', (a) => (a.tokenAnalysis.profiles[0].method = {} as never)],
  ['raw cost', (a) => (a.modelCalls[0].cost!.input = Infinity)],
  [
    'turn summary',
    (a) =>
      (a.turns = [
        {
          firstCall: 1,
          lastCall: 1,
          prompt: null,
          combinedCalls: false,
          status: null,
          durationMs: null,
          summary: null!,
        },
      ]),
  ],
  ['session id', (a) => (a.session.id = '  ')],
  ['duplicate position', (a) => a.modelCalls[1].contextItemIndexes.push(0)],
  ['non-array positions', (a) => (a.modelCalls[1].addedItemIndexes = {} as never)],
  ['overlap', (a) => a.contextItems[0].presence.push(a.contextItems[0].presence[0])],
  ['null item', (a) => (a.contextItems[0] = null!)],
  ['age', (a) => (a.modelCalls[0].tokenAnalysis.age = null!)],
  ['tokenizers', (a) => (a.tokenAnalysis.tokenizerMethods = null!)],
  ['notes', (a) => (a.contextItems[0].tokenEstimates[0].noteCodes = null!)],
  ['coverage', (a) => (a.session.calculatedTokenTurnsCoverage = null!)],
  ['statistics', (a) => Object.assign(a, { userTurnStats: {} })],
  ['explanations', (a) => Object.assign(a.modelCalls[0].tokenAnalysis, { explanationCodes: {} })],
  ['measurement', (a) => Object.assign(a.modelCalls[0].economics, { cacheReadMeasured: 'false' })],
  ['profiles', (a) => a.tokenAnalysis.profiles.push(a.tokenAnalysis.profiles[0])],
  [
    'tools',
    (a) => {
      const tool = { id: 't', name: 'read', failed: false };
      a.modelCalls[0].toolCallsAfter = [tool, tool];
    },
  ],
  ['duplicate codes', (a) => (a.modelCalls[0].economics.explanationCodes = ['a', 'a'])],
  ['range', (a) => (a.contextItems[0].presence[0].endCall = Number.MAX_SAFE_INTEGER)],
  [
    'turn',
    (a) =>
      (a.turns = [
        {
          firstCall: 1,
          lastCall: Number.MAX_SAFE_INTEGER,
          prompt: null,
          durationMs: null,
          status: null,
          combinedCalls: false,
        },
      ]),
  ],
  ['gap', (a) => (a.modelCalls[0].index = Number.MAX_SAFE_INTEGER)],
  ['profile reference', (a) => (a.tokenAnalysis.profiles = [])],
  ['weight', (a) => (a.contextItems[0].tokenEstimates = [])],
  [
    'lineage',
    (a) => a.lineage.push({ from: 'missing', to: 'missing', kind: 'frameworkCompaction' }),
  ],
  ['compaction', (a) => (a.modelCalls[0].compactionBefore = 'missing')],
])('rejects malformed %s before rendering', (_, mutate) => {
  const input = structuredClone(previous) as WireSessionAnalysis;
  mutate(input);
  expect(() => indexAnalysis(input)).toThrow(AnalysisValidationError);
});
