import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, expect, it } from 'vitest';
import { testAnalysis } from '../context-river/test-data';
import { formatMetric } from '../context-river/format';
import { indexTestAnalysis } from '../testing/wire-analysis';
import ItemHoverCard from './ItemHoverCard.svelte';

afterEach(cleanup);

it('keeps long, interrupted lifetimes compact and shows partial exposure without guessing tokens', async () => {
  const indexed = indexTestAnalysis(testAnalysis());
  const item = indexed.itemById.get('gap')!;
  item.presence = Array.from({ length: 500 }, (_, i) => ({
    startCall: 2 * i + 1,
    endCall: 2 * i + 1,
  }));
  item.lastModelCall = 999;
  item.presenceCallCount = 500;
  item.tokenTurns = 105600;
  Object.assign(item.tokenTurnsCoverage, { coveredCalls: 499, totalCalls: 500 });
  const { rerender } = render(ItemHoverCard, { props: { indexed, item, hoveredCallIndex: 2 } });
  expect(screen.queryByText(/^Tokens/)).toBeNull();
  expect(screen.getByText('Calls 1–999 · 500 calls in 500 ranges')).toBeVisible();
  expect(screen.getByText(`${formatMetric(105600)} token-turns`)).toBeVisible();
  expect(screen.getByText('499 / 500')).toBeVisible();
  await rerender({ hoveredCallIndex: 1 });
  expect(screen.getByText('Tokens at call 1')).toBeVisible();
  await rerender({ hoveredCallIndex: null });
  expect(screen.queryByText(/^Tokens/)).toBeNull();
});

it('shows a single call and unavailable estimates without substituting zero', () => {
  const indexed = indexTestAnalysis(testAnalysis());
  const item = indexed.itemById.get('a')!;
  item.lastModelCall = 1;
  item.presence[0].endCall = 1;
  item.presenceCallCount = 1;
  indexed.itemEstimateByProfile.get(item.id)!.get('profile-1')!.tokens = null;
  item.tokenTurns = null;
  Object.assign(item.tokenTurnsCoverage, { coveredCalls: 0, totalCalls: 1 });
  render(ItemHoverCard, { props: { indexed, item, hoveredCallIndex: 1 } });
  expect(screen.getByText('Tokens at call 1')).toBeVisible();
  expect(screen.getByText('Call 1')).toBeVisible();
  expect(screen.getAllByText('Unknown')).toHaveLength(2);
  expect(screen.getByText('0 / 1')).toBeVisible();
});
