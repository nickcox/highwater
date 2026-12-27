import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { indexTestAnalysis } from '../testing/wire-analysis';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adjacentCompactionAnalysis, costAssessmentOf, testAnalysis } from './test-data';
import EconomicsTrack from './EconomicsTrack.svelte';
import type { CompactionDetails } from '../types';

afterEach(cleanup);

const marker = { compactionId: 'compact-1', beforeModelCall: 3, ownCall: null, x: 230 };

function renderCostTrack(values: Array<number | null>) {
  const analysis = testAnalysis();
  analysis.modelCalls.forEach((call, index) => {
    const total = values[index] ?? null;
    call.cost =
      total === null
        ? { input: null, output: null, cacheRead: null, cacheWrite: null, total: null }
        : { input: total, output: 0, cacheRead: 0, cacheWrite: 0, total };
    call.costAssessment =
      total === null
        ? costAssessmentOf('unknown', null)
        : costAssessmentOf(total === 0 ? 'free' : 'recorded', total);
  });
  const indexed = indexTestAnalysis(analysis);
  const columns = analysis.modelCalls.map((call, index) => ({
    callIndex: call.index,
    x: 80 + index * 100,
    totalDisplayWeight: 1,
  }));
  const view = render(EconomicsTrack, {
    props: {
      indexed,
      columns,
      compactionMarkers: [marker],
      width: 600,
      mode: 'cost',
      pinnedCallIndex: null,
      hoveredCallIndex: null,
      onPinCall: () => {},
      onHoverCall: () => {},
      onMarkClick: () => {},
    },
  });
  return view.container;
}

function cacheTrackProps() {
  const analysis = testAnalysis();
  analysis.modelCalls.forEach((call) => {
    call.provider = 'anthropic';
    call.api = 'anthropic-messages';
    call.usage = { ...call.usage, input: 50, cacheRead: 50, cacheWrite: 0 };
    call.economics = {
      ...call.economics,
      policyId: 'anthropic-messages-cache-v1',
      usageCompleteness: 'complete',
      costCompleteness: 'complete',
      promptTokens: 100,
      cacheReadRatio: 0.5,
      cacheWriteStatus: 'reported',
      cacheWriteRatio: 0,
      freshRatio: 0.5,
      piPromptCost: 0,
    };
  });
  analysis.economics = {
    ...analysis.economics,
    supportedPolicyIds: ['anthropic-messages-cache-v1'],
    usageCompleteness: { complete: 4, partial: 0, missing: 0, unsupported: 0 },
    costCompleteness: { complete: 4, partial: 0, missing: 0, unsupported: 0 },
    cacheReadEligibleCalls: 4,
    cacheReadPromptTokens: 400,
    cacheReadTokens: 200,
    cacheReadRatio: 0.5,
  };
  const props = {
    indexed: indexTestAnalysis(analysis),
    columns: analysis.modelCalls.map((modelCall, index) => ({
      callIndex: modelCall.index,
      x: 80 + index * 100,
      totalDisplayWeight: 1,
    })),
    compactionMarkers: [marker],
    width: 600,
    mode: 'cache' as const,
    cacheView: 'tokens' as const,
    pinnedCallIndex: 1,
    hoveredCallIndex: null,
    onPinCall: () => {},
    onHoverCall: () => {},
    onMarkClick: () => {},
    onReadoutChange: vi.fn(),
  };
  return props;
}

describe('EconomicsTrack cost scaling', () => {
  it.each([
    ['sub-dollar values', [0.03, 0.01, null, 0]],
    ['micro-dollar values', [0.0000000123, 0.0000000001, null, 0]],
  ])('uses the positive session maximum for %s', (_description, values) => {
    const container = renderCostTrack(values as Array<number | null>);
    const positiveDots = [...container.querySelectorAll<SVGCircleElement>('.cost-dot')];
    expect(positiveDots.length).toBeGreaterThan(0);
    const topPoint = Math.min(...positiveDots.map((dot) => Number(dot.getAttribute('cy'))));
    expect(topPoint).toBeCloseTo(14, 5);
    const nonzeroPoint = Math.max(...positiveDots.map((dot) => Number(dot.getAttribute('cy'))));
    expect(nonzeroPoint).toBeLessThan(108);
  });

  it('retains a distinct zero mark when every known cost is zero', () => {
    const container = renderCostTrack([0, 0, null, 0]);
    expect(container.querySelectorAll('.cost-dot')).toHaveLength(0);
    expect(container.querySelectorAll('.cost-zero')).toHaveLength(3);
    expect(container.querySelectorAll('.missing-mark')).toHaveLength(1);
  });

  it('refreshes the pinned readout when switching from tokens to share', async () => {
    const props = cacheTrackProps();
    const view = render(EconomicsTrack, { props });
    await view.rerender({ ...props, cacheView: 'share' });
    const onReadoutChange = props.onReadoutChange;
    expect(onReadoutChange).toHaveBeenLastCalledWith(expect.stringContaining('100 input tokens'));
    expect(onReadoutChange).toHaveBeenLastCalledWith(expect.stringContaining('50.0%'));
  });

  it('shows recorded zero counts but no share for a zero prompt', () => {
    const props = cacheTrackProps();
    const call = props.indexed.analysis.modelCalls[0];
    Object.assign(call.usage, { input: 0, cacheRead: 0 });
    Object.assign(call.economics, {
      promptTokens: 0,
      cacheReadMeasured: false,
      cacheReadRatio: null,
      cacheWriteRatio: null,
      freshRatio: null,
    });
    const view = render(EconomicsTrack, { props });
    const mark = view.container.querySelector('#economics-call-1')!;
    const counts = 'Cache read 0 · Cache write 0 · Fresh input 0';
    expect(mark.getAttribute('aria-label')).toContain(counts);
    expect(mark.querySelector('title')?.textContent).toContain('cache-read share Unknown');
    expect(props.onReadoutChange).toHaveBeenLastCalledWith(
      expect.stringContaining(`${counts} · Cache-read share unavailable`),
    );
  });

  it('does not round tiny measured reads to zero in labels or readouts', () => {
    const props = cacheTrackProps();
    const call = props.indexed.analysis.modelCalls[0];
    Object.assign(call.usage, { input: 9999, cacheRead: 1 });
    Object.assign(call.economics, {
      promptTokens: 10000,
      cacheReadRatio: 0.0001,
      freshRatio: 0.9999,
    });
    const view = render(EconomicsTrack, { props: { ...props, cacheView: 'share' } });
    const mark = view.container.querySelector('#economics-call-1')!;
    expect(mark.getAttribute('aria-label')).toContain('Cache read <0.1%');
    expect(mark.querySelector('title')?.textContent).toContain('cache-read share <0.1%');
    expect(props.onReadoutChange).toHaveBeenLastCalledWith(
      expect.stringContaining('cache-read share <0.1%'),
    );
  });

  it('labels only the newly pinned cache bar as pinned', async () => {
    const props = cacheTrackProps();
    const view = render(EconomicsTrack, { props });
    await view.rerender({ pinnedCallIndex: 2 });
    const label = (callIndex: number) =>
      view.container.querySelector(`#economics-call-${callIndex}`)?.getAttribute('aria-label');
    expect(label(2)).toContain('· pinned');
    expect(label(1)).not.toContain('· pinned');
  });

  it('clusters adjacent events in a separate lane without pinning on open', async () => {
    const analysis = testAnalysis();
    analysis.modelCalls.forEach((call, index) => {
      call.provider = 'anthropic';
      call.api = 'anthropic-messages';
      call.usage = {
        ...call.usage,
        input: index === 0 ? 500 : 1000,
        cacheRead: index === 0 ? 500 : 0,
        cacheWrite: 0,
      };
      call.economics = {
        ...call.economics,
        policyId: 'anthropic-messages-cache-v1',
        usageCompleteness: 'complete',
        promptTokens: 1000,
        cacheReadMeasured: true,
        cacheReadRatio: index === 0 ? 0.5 : 0,
        cacheWriteStatus: 'reported',
        costCompleteness: 'complete',
        cacheWriteRatio: 0,
        freshRatio: index === 0 ? 0.5 : 1,
        piPromptCost: 0,
        cacheRatioDiscontinuity: null,
      };
    });
    analysis.economics = {
      ...analysis.economics,
      supportedPolicyIds: ['anthropic-messages-cache-v1'],
      usageCompleteness: { complete: 4, partial: 0, missing: 0, unsupported: 0 },
      costCompleteness: { complete: 4, partial: 0, missing: 0, unsupported: 0 },
      cacheReadEligibleCalls: 4,
      cacheReadPromptTokens: 4000,
      cacheReadTokens: 500,
      cacheReadRatio: 0.125,
    };
    analysis.modelCalls[1].economics.cacheRatioDiscontinuity = {
      previousCallIndex: 1,
      direction: 'drop',
      previousRatio: 0.5,
      currentRatio: 0,
      delta: 0.5,
      magnitude: 'large',
      method: 'adjacent-cache-read-share-v1',
      previousPromptTokens: 1000,
      currentPromptTokens: 1000,
      compactionBefore: null,
    };
    analysis.modelCalls[3].model = 'different-model';
    const onPinCall = vi.fn();
    const onEventBreakdownChange = vi.fn();
    const view = render(EconomicsTrack, {
      props: {
        indexed: indexTestAnalysis(analysis),
        columns: analysis.modelCalls.map((call, index) => ({
          callIndex: call.index,
          x: 80 + index * 10,
          totalDisplayWeight: 1,
        })),
        compactionMarkers: [{ ...marker, x: 95 }],
        width: 160,
        mode: 'cache',
        pinnedCallIndex: null,
        hoveredCallIndex: null,
        onPinCall,
        onHoverCall: () => {},
        onMarkClick: () => {},
        onEventBreakdownChange,
      },
    });

    const cluster = view.container.querySelector('.track-event-cluster') as SVGGElement;
    expect(cluster).not.toBeNull();
    expect(cluster.querySelector('.event-count-badge')).not.toBeNull();
    await fireEvent.click(cluster);
    expect(onEventBreakdownChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        events: expect.arrayContaining([expect.objectContaining({ callIndex: 2 })]),
      }),
    );
    const replacement = structuredClone(analysis);
    replacement.modelCalls[1].usage.input = 750;
    replacement.modelCalls[1].usage.cacheRead = 250;
    replacement.modelCalls[1].economics.cacheReadRatio = 0.25;
    replacement.modelCalls[1].economics.freshRatio = 0.75;
    replacement.modelCalls[1].economics.cacheRatioDiscontinuity!.currentRatio = 0.25;
    replacement.modelCalls[1].economics.cacheRatioDiscontinuity!.delta = 0.25;
    replacement.modelCalls[1].economics.cacheRatioDiscontinuity!.magnitude = 'notable';
    replacement.modelCalls[3].model = 'replacement-model';
    await view.rerender({
      indexed: indexTestAnalysis(replacement),
      columns: analysis.modelCalls.map((call, index) => ({
        callIndex: call.index,
        x: 80 + index * 10,
        totalDisplayWeight: 1,
      })),
      mode: 'cache',
      pinnedCallIndex: null,
      hoveredCallIndex: null,
      onPinCall,
      onHoverCall: () => {},
      onMarkClick: () => {},
      onEventBreakdownChange,
    });
    const updatedBreakdown = onEventBreakdownChange.mock.lastCall?.[0];
    expect(updatedBreakdown.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: expect.stringContaining('25.0%') }),
        expect.objectContaining({ label: expect.stringContaining('replacement-model') }),
      ]),
    );
    expect(onPinCall).not.toHaveBeenCalled();
    view.component.closeEventBreakdown();
    await waitFor(() => expect(cluster).toHaveFocus());
    const incomplete = structuredClone(analysis);
    incomplete.modelCalls[1].economics.cacheReadMeasured = false;
    await view.rerender({ indexed: indexTestAnalysis(incomplete) });
    await fireEvent.click(view.container.querySelector('.track-event-cluster')!);
    expect(
      onEventBreakdownChange.mock.lastCall?.[0]?.events.map(
        (event: { kind: string }) => event.kind,
      ),
    ).toEqual(['compaction', 'targetChange']);
  });
});

describe('EconomicsTrack compaction span', () => {
  function renderCompaction(details: Partial<CompactionDetails>, adjacent = false) {
    const analysis = adjacent ? adjacentCompactionAnalysis() : testAnalysis();
    const markers = analysis.compactions.map((compaction) => {
      Object.assign(compaction.details, details);
      const ownCall = compaction.details.summaryCall;
      return { ...marker, compactionId: compaction.id, ownCall, x: ownCall === 2 ? 180 : marker.x };
    });
    const indexed = indexTestAnalysis(analysis);
    const columns = analysis.modelCalls.map((call, index) => ({
      callIndex: call.index,
      x: 80 + index * 100,
      totalDisplayWeight: 1,
    }));
    const { container } = render(EconomicsTrack, {
      props: {
        indexed,
        columns,
        compactionMarkers: markers,
        width: 600,
        mode: 'cost',
        pinnedCallIndex: null,
        hoveredCallIndex: null,
        onPinCall: () => {},
        onHoverCall: () => {},
        onMarkClick: () => {},
      },
    });
    return container;
  }

  it('labels adjacent checkpoints by source sequence rather than sorted ID position', () => {
    const analysis = adjacentCompactionAnalysis();
    analysis.contextItems.find((item) => item.id === 'summary')!.metadata.sourceSequence = '5';
    analysis.contextItems.find((item) => item.id === 'other')!.metadata.sourceSequence = '6';
    const { container } = render(EconomicsTrack, {
      props: {
        ...cacheTrackProps(),
        indexed: indexTestAnalysis(analysis),
        compactionMarkers: [
          { ...marker, compactionId: 'a', x: 150, ownCall: 2 },
          { ...marker, compactionId: 'a-close', x: 230 },
        ],
      },
    });
    const labels = Array.from(container.querySelectorAll('.track-compaction-marker'), (element) =>
      element.getAttribute('aria-label'),
    );
    expect(labels).toEqual([
      expect.stringContaining('source sequence 6'),
      expect.stringContaining('source sequence 5'),
    ]);
  });

  it('ends adjacent spans at their own markers even when the boundary is shared', () => {
    const container = renderCompaction({ startedBeforeModelCall: 2 }, true);
    const spans = container.querySelectorAll('line.compaction-span');
    expect(Array.from(spans, (span) => span.getAttribute('x2')).sort()).toEqual(['180', '230']);
  });

  it('draws the calls a background compaction ran over', () => {
    const container = renderCompaction({ startedBeforeModelCall: 2 });
    const span = container.querySelector('line.compaction-span')!;
    expect(span.getAttribute('x1')).toBe('130');
    expect(span.getAttribute('x2')).toBe('230');
    expect(span.querySelector('title')).toHaveTextContent(
      'Compaction ran in the background from before call 2 to before call 3',
    );
  });

  it("ends at the compaction's own call when it is the call just before the compaction", () => {
    const container = renderCompaction({ startedBeforeModelCall: 2, summaryCall: 2 });
    const span = container.querySelector('line.compaction-span')!;
    expect(span.getAttribute('x1')).toBe('130');
    expect(span.getAttribute('x2')).toBe('180');
  });

  it('draws no span for a compaction applied where it started', () => {
    const container = renderCostTrack([1, 1, 1]);
    expect(container.querySelector('line.compaction-span')).toBeNull();
  });
});

describe('EconomicsTrack y-axis', () => {
  it('keeps its labels outside the scrolling drawing and covers the margin only when scrolled', async () => {
    const props = cacheTrackProps();
    const view = render(EconomicsTrack, { props });
    const axis = view.container.querySelector('.track-y-axis')!;
    expect(axis.querySelectorAll('.track-y-label').length).toBeGreaterThan(0);
    expect(view.container.querySelector('svg .track-y-label')).toBeNull();
    expect(axis.classList.contains('scrolled')).toBe(false);
    await view.rerender({ ...props, scrolled: true });
    expect(axis.classList.contains('scrolled')).toBe(true);
  });
});
