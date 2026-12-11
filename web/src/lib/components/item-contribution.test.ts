import { describe, expect, it } from 'vitest';
import { indexTestAnalysis } from '../testing/wire-analysis';
import { testAnalysis } from '../context-river/test-data';
import type { IndexedAnalysis, ModelCall } from '../types';
import {
  callChanges,
  changeTokens,
  itemContributions as contributions,
  largestFirst,
} from './item-contribution';

function itemContributions(
  indexed: IndexedAnalysis,
  ids: string[],
  baseline: ModelCall | null,
  kind: 'added' | 'dropped',
) {
  return contributions(changeTokens(indexed, ids, baseline), kind);
}

function fixture() {
  const indexed = indexTestAnalysis(testAnalysis());
  const call = indexed.analysis.modelCalls[0];
  indexed.itemById.get('a')!.tokenEstimates[0].tokens = 25;
  indexed.itemById.get('retained')!.tokenEstimates[0].tokens = 75;
  return { indexed, call };
}

describe('change-group contribution shares', () => {
  it('uses only the listed items, regardless of accumulated context, framing or provider usage', () => {
    const { indexed, call } = fixture();
    call.tokenAnalysis.calculatedVisibleTokens = 1_000_000;
    call.reportedPromptTokens = 2_000_000;
    call.tokenAnalysis.calculatedRequestTokens = 1_000_050;
    const values = itemContributions(indexed, ['a', 'retained'], call, 'added');
    expect([...values.keys()]).toEqual(['a', 'retained']);
    expect(values.get('a')).toEqual({
      share: 0.25,
      detail: 'Estimated 25 tokens; 25% of estimated added tokens (call 1)',
    });
    expect(values.get('retained')!.share).toBe(0.75);
    expect(itemContributions(indexed, ['a'], call, 'added').get('a')!.share).toBe(1);
  });
  it('does not let unrelated incomplete retained context suppress complete change estimates', () => {
    const { indexed, call } = fixture();
    call.tokenAnalysis.calculatedVisibleTokens = null;
    call.tokenAnalysis.estimateCoverage.unavailableItems = 1;
    expect(itemContributions(indexed, ['a', 'retained'], call, 'added').get('a')!.share).toBe(0.25);
  });
  it('uses the supplied previous profile for dropped tokens without falling back to another profile', () => {
    const { indexed, call } = fixture();
    indexed.itemById.get('a')!.tokenEstimates.push({
      ...indexed.itemById.get('a')!.tokenEstimates[0],
      profileId: 'previous',
      tokens: 60,
    });
    indexed.itemById.get('retained')!.tokenEstimates.push({
      ...indexed.itemById.get('retained')!.tokenEstimates[0],
      profileId: 'previous',
      tokens: 40,
    });
    call.tokenizationProfileId = 'previous';
    const value = itemContributions(indexed, ['a', 'retained'], call, 'dropped').get('a')!;
    expect(value.share).toBe(0.6);
    expect(value.detail).toContain('estimated dropped tokens');
    call.tokenizationProfileId = 'missing';
    expect(itemContributions(indexed, ['a'], call, 'dropped').get('a')!.share).toBeNull();
    expect(itemContributions(indexed, ['a'], null, 'dropped').get('a')!.detail).toContain(
      'no previous call',
    );
  });
  it('keeps real zero distinct from unknown and qualifies the whole group when any estimate is incomplete', () => {
    const { indexed, call } = fixture();
    const estimate = indexed.itemById.get('a')!.tokenEstimates[0];
    estimate.tokens = 0;
    expect(itemContributions(indexed, ['a', 'retained'], call, 'added').get('a')!.share).toBe(0);
    for (const coverage of ['partial', 'unavailable'] as const) {
      estimate.coverage = coverage;
      const values = itemContributions(indexed, ['a', 'retained'], call, 'added');
      expect(values.get('a')!.share).toBeNull();
      expect(values.get('retained')!.share).toBeNull();
    }
    estimate.coverage = 'complete';
    estimate.tokens = null;
    expect(
      itemContributions(indexed, ['a', 'retained'], call, 'added').get('retained')!.share,
    ).toBeNull();
  });
  it('does not fabricate percentages for all-zero groups or overflowed totals', () => {
    const { indexed, call } = fixture();
    indexed.itemById.get('a')!.tokenEstimates[0].tokens = 0;
    expect(itemContributions(indexed, ['a'], call, 'added').get('a')!.share).toBeNull();
    indexed.itemById.get('a')!.tokenEstimates[0].tokens = Number.MAX_SAFE_INTEGER;
    expect(itemContributions(indexed, ['a', 'retained'], call, 'added').get('a')!.share).toBeNull();
    expect(itemContributions(indexed, [], call, 'added').size).toBe(0);
  });
});

describe('change-group token totals', () => {
  it('uses the preceding call in analysis order even when call indices are not consecutive', () => {
    const { indexed, call: previous } = fixture();
    const call = indexed.analysis.modelCalls[1];
    call.index = 10;
    call.addedItemIds = ['a'];
    call.droppedItemIds = ['a'];
    call.tokenizationProfileId = 'different';
    const { added, dropped } = callChanges(indexed, call);
    expect(dropped.baseline).toBe(previous);
    expect(dropped.total).toBe(25);
    expect(added.baseline).toBe(call);
    expect(added.items.get('a')?.tokens).toBeNull();
  });

  it('withholds a subtotal when a numeric partial estimate makes it overflow', () => {
    const { indexed, call } = fixture();
    const estimate = indexed.itemById.get('a')!.tokenEstimates[0];
    estimate.tokens = Number.MAX_SAFE_INTEGER;
    estimate.coverage = 'partial';
    const change = changeTokens(indexed, ['a', 'retained'], call);
    expect(change.total).toBeNull();
    expect(change.items.get('a')).toEqual({ tokens: Number.MAX_SAFE_INTEGER, partial: true });
    expect(contributions(change, 'added').get('retained')?.detail).toContain(
      'total incomplete or unavailable',
    );
  });

  it('totals complete estimates and orders items largest first', () => {
    const { indexed, call } = fixture();
    const change = changeTokens(indexed, ['a', 'retained'], call);
    expect(change).toMatchObject({ total: 100, complete: true });
    expect(change.items.get('a')).toEqual({ tokens: 25, partial: false });
    expect(largestFirst(['a', 'retained'], change.items)).toEqual(['retained', 'a']);
  });
  it('marks a total partial when an item has no complete estimate, and puts unknown sizes last', () => {
    const { indexed, call } = fixture();
    indexed.itemById.get('retained')!.tokenEstimates[0].coverage = 'unavailable';
    const change = changeTokens(indexed, ['retained', 'a', 'missing-item'], call);
    expect(change).toMatchObject({ total: 25, complete: false });
    expect(change.items.get('retained')).toEqual({ tokens: null, partial: true });
    expect(largestFirst(['retained', 'a', 'missing-item'], change.items)).toEqual([
      'a',
      'retained',
      'missing-item',
    ]);
  });
  it('has no estimates without a baseline call', () => {
    const { indexed } = fixture();
    expect(changeTokens(indexed, ['a'], null)).toMatchObject({ total: 0, complete: false });
  });
});
