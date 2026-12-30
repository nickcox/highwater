import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { indexTestAnalysis } from '../testing/wire-analysis';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { testAnalysis } from '../context-river/test-data';
import { sessionScenario } from '../testing/session-scenarios';
import { versionScenario } from '../testing/version-scenario';
import ItemDetails from './ItemDetails.svelte';
import type { ItemContentLoader } from '../api/client';
import { inspectorSections } from '../state/inspector-sections';

afterEach(cleanup);

it.each([
  ['assumed-gpt6-o200k-base', 'modelTokenizer', 'o200k_base (assumed)'],
  ['tiktoken-o200k-base', 'modelTokenizer', 'o200k_base'],
  ['tiktoken-o200k-base', 'apiSerializationEstimate', 'Estimated API serialisation · o200k_base'],
  ['assumed-gpt6-o200k-base', 'reportedUsage', 'From reported usage'],
  ['assumed-gpt6-o200k-base', 'characterHeuristic', 'Character-based approximation'],
  ['assumed-gpt6-o200k-base', 'unavailable', 'Unavailable'],
] as const)('keeps the item method for %s with %s', (rule, method, expected) => {
  const indexed = indexTestAnalysis(testAnalysis());
  Object.assign(indexed.analysis.tokenAnalysis.profiles[0], {
    provider: 'openai',
    model: 'example',
    tokenizerFamily: 'o200k',
    rule,
    method: 'modelTokenizer',
  });
  const item = indexed.itemById.get('a')!;
  Object.assign(item.tokenEstimates[0], { method, coverage: 'partial' });
  render(ItemDetails, { props: { item, indexed, callIndex: 1, pinnedCallIndex: 1 } });
  expect(
    screen.getByText('Estimate basis').nextElementSibling?.textContent?.trim().replace(/\s+/g, ' '),
  ).toBe(`openai / example · ${expected} · call 1 · partial`);
});

it('keeps the item method and call context when the profile is missing', () => {
  const indexed = indexTestAnalysis(testAnalysis());
  indexed.analysis.tokenAnalysis.profiles = [];
  const item = indexed.itemById.get('a')!;
  render(ItemDetails, { props: { item, indexed, callIndex: 1, pinnedCallIndex: 1 } });
  expect(screen.getByText('Estimate basis').nextElementSibling).toHaveTextContent(
    /^test \/ m · Character-based approximation · call 1 · complete$/,
  );
});

it('keeps the unmeasured Claude qualification once in the item estimate basis', () => {
  const indexed = indexTestAnalysis(testAnalysis());
  Object.assign(indexed.analysis.tokenAnalysis.profiles[0], {
    tokenizerFamily: 'ctok-claude-v5',
    rule: 'assumed-latest-claude-ctok',
    method: 'apiSerializationEstimate',
  });
  const item = indexed.itemById.get('a')!;
  item.tokenEstimates[0].method = 'apiSerializationEstimate';
  render(ItemDetails, { props: { item, indexed, callIndex: 1, pinnedCallIndex: 1 } });
  const basis = screen.getByText('Estimate basis').nextElementSibling!;
  expect(basis).toHaveTextContent(
    /Reconstructed tokeniser \(ctok\) for the newest measured generation.*this model has not been measured/,
  );
  expect(basis.textContent?.match(/ctok/g)).toHaveLength(1);
});

it('offers only the current item diagnostic fields for manual copying without a clipboard', async () => {
  const indexed = indexTestAnalysis(testAnalysis());
  const item = indexed.itemById.get('a')!;
  item.metadata = { path: '/private/path' };
  item.tokenEstimates[0].noteCodes = ['new-item-note'];
  const view = render(ItemDetails, { props: { item, indexed, callIndex: 1, pinnedCallIndex: 1 } });
  await fireEvent.click(view.container.querySelector('.item-diagnostics summary')!);
  expect(screen.getByText('new-item-note')).toBeInTheDocument();
  const copy = () =>
    fireEvent.click(screen.getByRole('button', { name: 'Copy diagnostic details' }));
  await copy();
  const fallback = () =>
    screen.getByRole('textbox', { name: 'diagnostic details' }) as HTMLTextAreaElement;
  expect(fallback().readOnly).toBe(true);
  expect(JSON.parse(fallback().value)).toEqual({
    contextId: 'a',
    sourceRecordId: item.sourceRecordId,
    sourceToolCallId: 'tool-1',
    callIndex: 1,
    estimateProfileId: 'profile-1',
    profileIds: ['profile-1'],
    compactionIds: ['compact-1'],
    diagnosticCodes: ['new-item-note'],
  });
  await view.rerender({ item: indexed.itemById.get('retained')! });
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByText(/Clipboard is unavailable/)).toBeNull();
  await copy();
  expect(JSON.parse(fallback().value)).toMatchObject({
    contextId: 'retained',
    compactionIds: ['compact-1'],
  });
  expect(fallback().value).not.toContain('new-item-note');
});

it('shows exact counts and distinguishes profiles with the same model name', () => {
  const indexed = indexTestAnalysis(testAnalysis());
  const profiles = indexed.analysis.tokenAnalysis.profiles;
  profiles.push({ ...profiles[0], id: 'second-profile', provider: 'other', api: 'responses' });
  const item = indexed.itemById.get('a')!;
  const estimate = item.tokenEstimates[0];
  item.tokenEstimates = [
    { ...estimate, tokens: 1060 },
    { ...estimate, profileId: 'second-profile', tokens: 1120 },
    { ...estimate, profileId: 'missing-profile', tokens: null },
  ];
  const view = render(ItemDetails, { props: { item, indexed, pinnedCallIndex: 1 } });
  const rows = view.container.querySelectorAll('.item-diagnostics ul:first-of-type li');
  expect(rows[0]).toHaveTextContent('test / m · 1,060 tokens · Character heuristic');
  expect(rows[1]).toHaveTextContent('other / m / responses · 1,120 tokens · Character heuristic');
  expect(rows[2]).toHaveTextContent('Unknown model 3 · Unknown tokens');
  expect(screen.getByText('Profile estimates').nextElementSibling).not.toHaveTextContent(
    /profile-|second-profile|characterHeuristic|1.1K/,
  );
});

it.each([
  [190, 200, true],
  [191, 201, false],
  [91, 100, false],
  [90, 100, true],
  [0, 10, true],
  [100, 100, false],
  [null, 200, false],
] as const)('compares profile estimates %s and %s', (low, high, visible) => {
  const indexed = indexTestAnalysis(testAnalysis());
  const original = indexed.itemById.get('a')!;
  const estimate = original.tokenEstimates[0]!;
  const item = {
    ...original,
    tokenEstimates: [
      { ...estimate, tokens: low },
      { ...estimate, tokens: high, profileId: 'missing-profile' },
    ],
  };
  const view = render(ItemDetails, { props: { item, indexed, pinnedCallIndex: 1 } });
  expect(Boolean(screen.queryByText('Profile estimates'))).toBe(visible);
  if (visible) {
    const list = view.container.querySelector('.item-diagnostics ul')!;
    expect(list).toHaveTextContent(indexed.analysis.tokenAnalysis.profiles[0]!.model);
    expect(list).toHaveTextContent('Unknown model 2');
    expect(list).not.toHaveTextContent(/missing-profile|profile-1/);
  }
});

describe('ItemDetails presence feedback', () => {
  it('inspects first inclusion independently of estimate and pin, hiding only at that pin', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const onInspectCall = vi.fn();
    const view = render(ItemDetails, {
      props: {
        item: indexed.itemById.get('a')!,
        indexed,
        callIndex: 1,
        pinnedCallIndex: 1,
        onInspectCall,
      },
    });
    expect(screen.queryByRole('button', { name: /Go to first appearance/ })).toBeNull();
    await view.rerender({ pinnedCallIndex: 2, callIndex: 2 });
    await fireEvent.click(screen.getByRole('button', { name: 'Go to first appearance · 1' }));
    expect(onInspectCall).toHaveBeenLastCalledWith(1);
    await view.rerender({ pinnedCallIndex: 4, callIndex: 4 });
    expect(screen.getByRole('button', { name: 'Go to first appearance · 1' })).toBeInTheDocument();
    await view.rerender({ pinnedCallIndex: null, callIndex: null });
    expect(screen.getByRole('button', { name: 'Go to first appearance · 1' })).toBeInTheDocument();
    await view.rerender({ item: indexed.itemById.get('retained')! });
    await fireEvent.click(screen.getByRole('button', { name: 'Go to first appearance · 2' }));
    expect(onInspectCall).toHaveBeenLastCalledWith(2);
    await view.rerender({ pinnedCallIndex: 2 });
    expect(screen.queryByRole('button', { name: /Go to first appearance/ })).toBeNull();
    await view.rerender({
      item: { ...indexed.itemById.get('summary')!, presence: [] },
      pinnedCallIndex: null,
    });
    expect(screen.queryByRole('button', { name: /Go to first appearance/ })).toBeNull();
  });
  it('omits the bulk-collapse action and preserves manually chosen sections across panel reopening', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const sections = {
      ...inspectorSections(),
      diagnostics: true,
      preview: true,
      expandedPreview: true,
    };
    const item = {
      ...indexed.itemById.get('a')!,
      preview: {
        kind: 'toolResult' as const,
        text: 'Compact preview',
        expandedText: 'Expanded preview',
        truncated: false,
        expandedTruncated: false,
      },
    };
    const view = render(ItemDetails, { props: { item, indexed, sections, pinnedCallIndex: 1 } });
    expect(screen.queryByRole('button', { name: 'Collapse details' })).toBeNull();
    expect(view.container.querySelector('.item-diagnostics')).toHaveAttribute('open', '');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await view.rerender({ item: null });
    await view.rerender({ item });
    expect(view.container.querySelector('.item-diagnostics')).toHaveAttribute('open', '');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    const diagnostics = view.container.querySelector('.item-diagnostics') as HTMLDetailsElement;
    diagnostics.open = false;
    await fireEvent(diagnostics, new Event('toggle'));
    await view.rerender({ item: null });
    await view.rerender({ item });
    expect(view.container.querySelector('.item-diagnostics')).not.toHaveAttribute('open', '');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.queryByRole('button', { name: 'Collapse details' })).toBeNull();
  });
  it('restores read-more choices, switches truncation hints, and omits the control without extra content', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const item = {
      ...indexed.itemById.get('a')!,
      preview: {
        kind: 'toolResult' as const,
        text: 'Compact',
        expandedText: 'Expanded <img src=x>',
        truncated: true,
        expandedTruncated: true,
      },
    };
    const sections = { ...inspectorSections(), preview: true, expandedPreview: true };
    const view = render(ItemDetails, { props: { item, indexed, sections } });
    expect(view.container.querySelector('.preview-details details')).toBeNull();
    expect(view.container.querySelector('.preview-details pre')).toHaveTextContent(
      'Expanded <img src=x>',
    );
    expect(view.container.querySelector('img')).toBeNull();
    expect(screen.getByText('Expanded preview truncated.')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(view.container.querySelector('.content-preview')).toHaveTextContent('Compact');
    expect(screen.queryByText(/Compact preview truncated/)).toBeNull();
    expect(screen.queryByText('Expanded preview truncated.')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    await view.rerender({ item: null });
    await view.rerender({ item });
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await view.rerender({
      item: {
        ...item,
        preview: { ...item.preview, expandedText: 'Compact', expandedTruncated: false },
      },
    });
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Show less' })).toBeNull();
    expect(view.container.querySelector('.preview-details pre')).toBeNull();
  });

  it('loads a compact preview only on request, then appends the next page as text', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const base = indexed.itemById.get('a')!;
    const item = {
      ...base,
      preview: { kind: 'text' as const, text: 'Short preview', truncated: true },
    };
    const loadItemContent = vi
      .fn()
      .mockResolvedValueOnce({ text: 'First\n<img src=x>', nextCursor: 'page-2' })
      .mockResolvedValueOnce({ text: '\nLast', nextCursor: null });
    const { container } = render(ItemDetails, {
      props: {
        indexed,
        item,
        loadItemContent,
        sections: { ...inspectorSections(), preview: true },
      },
    });
    expect(screen.getByText(/Short preview/)).toBeVisible();
    expect(loadItemContent).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(loadItemContent).toHaveBeenNthCalledWith(
      1,
      indexed.analysis.session.id,
      item.id,
      null,
      expect.any(AbortSignal),
    );
    await fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));
    expect(loadItemContent).toHaveBeenNthCalledWith(
      2,
      indexed.analysis.session.id,
      item.id,
      'page-2',
      expect.any(AbortSignal),
    );
    expect(container.querySelector('.preview-details pre')?.textContent).toBe(
      'First\n<img src=x>\nLast',
    );
    expect(container.querySelector('.preview-details img')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.getByText(/Short preview/)).toBeVisible();
  });

  it('cancels an expanded preview request when the selected item changes', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const item = {
      ...indexed.itemById.get('a')!,
      preview: { kind: 'text' as const, text: 'First preview', truncated: true },
    };
    const loadItemContent = vi.fn<ItemContentLoader>(() => new Promise<never>(() => {}));
    const view = render(ItemDetails, {
      props: {
        indexed,
        item,
        loadItemContent,
        sections: { ...inspectorSections(), preview: true },
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    const [, , , signal] = loadItemContent.mock.calls[0]!;
    await view.rerender({
      item: { ...item, id: 'other', preview: { ...item.preview, text: 'Second preview' } },
    });
    expect(signal.aborted).toBe(true);
    expect(screen.getByText(/Second preview/)).toBeVisible();
    expect(loadItemContent).toHaveBeenCalledTimes(1);
  });

  it('keeps a selected item absent at the pinned call and offers explicit reveal', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const onRevealInRiver = vi.fn();
    render(ItemDetails, {
      props: {
        item: indexed.itemById.get('gap')!,
        indexed,
        callIndex: 2,
        pinnedCallIndex: 2,
        onRevealInRiver,
      },
    });

    expect(screen.getByText(/not present at pinned call 2/)).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Reveal in River' }));
    expect(onRevealInRiver).toHaveBeenCalledWith('gap');
  });

  it('explains that a presence-less terminal item has no River location', () => {
    const indexed = indexTestAnalysis(sessionScenario('terminalSummaryOnly'));
    render(ItemDetails, {
      props: { item: indexed.analysis.contextItems[0], indexed },
    });

    expect(
      screen.getByText(/has no model-call presence.*no location to reveal/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reveal in River' })).toBeNull();
  });
});

describe('ItemDetails versions', () => {
  it('lists the versions and what changed with each new system prompt', async () => {
    const indexed = indexTestAnalysis(versionScenario());
    const onSelectItem = vi.fn();
    render(ItemDetails, { props: { item: indexed.itemById.get('s3')!, indexed, onSelectItem } });
    expect(screen.getByText('System · version 3 of 3')).toBeInTheDocument();
    expect(screen.getByText('Version 3 · call 4 · 110 tokens · this version')).toBeInTheDocument();
    expect(
      screen.getByText('Call 2: tools added: fetch, source_check, web_search'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Call 4: tool definitions changed: web_search; tools removed: fetch'),
    ).toBeInTheDocument();
    await fireEvent.click(
      screen.getByRole('button', { name: 'Version 2 · calls 2–3 · 120 tokens' }),
    );
    expect(onSelectItem).toHaveBeenLastCalledWith('s2');
  });

  it('lists tool definition versions without describing the change', () => {
    const indexed = indexTestAnalysis(versionScenario());
    render(ItemDetails, { props: { item: indexed.itemById.get('web1')!, indexed } });
    expect(screen.getByText('Tool definition · version 1 of 2')).toBeInTheDocument();
    expect(screen.queryByText(/^Call \d+:/)).toBeNull();
  });
});

describe('ItemDetails child session', () => {
  const listed = (id: string, displayName: string) => ({
    id,
    displayName,
    fileName: '',
    workingDirectory: null,
    startedAt: null,
    byteSize: null,
    modifiedAt: null,
    parentReference: 'parent',
  });

  it('links a tool result to the child session it started', () => {
    const analysis = testAnalysis();
    analysis.contextItems.find((item) => item.id === 'a')!.metadata.childSession = 'child-1';
    const indexed = indexTestAnalysis(analysis);
    render(ItemDetails, {
      props: {
        item: indexed.itemById.get('a')!,
        indexed,
        sessions: [listed('child-1', 'Explore the code')],
      },
    });
    expect(screen.getByRole('link', { name: 'Explore the code' })).toHaveAttribute(
      'href',
      '#/session/child-1',
    );

    cleanup();
    render(ItemDetails, { props: { item: indexed.itemById.get('a')!, indexed, sessions: [] } });
    expect(screen.getByText('Started a child session that is not listed.')).toBeInTheDocument();
  });
});

describe('ItemDetails lineage', () => {
  it('shows three links directly and omits empty directions', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const item = indexed.itemById.get('retained')!;
    const view = render(ItemDetails, { props: { indexed, item } });
    expect(screen.queryByText('Lineage')).toBeNull();
    indexed.incomingLineage.set(
      item.id,
      ['a', 'summary', 'gap'].map((from) => ({ from, to: item.id, kind: 'frameworkCompaction' })),
    );
    await view.rerender({ indexed: { ...indexed } });
    expect(screen.getByText('Predecessors').tagName).toBe('SPAN');
    expect(screen.getAllByRole('button', { name: /^Select predecessor / })).toHaveLength(3);
    expect(screen.queryByText(/Successors/)).toBeNull();
    await view.rerender({ item: indexed.itemById.get('a')! });
    expect(screen.queryByText('Predecessors')).toBeNull();
    expect(screen.getByText('Successors')).toBeVisible();
  });

  it('keeps long lists independent and resets both on item or session changes', async () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const item = indexed.itemById.get('summary')!;
    const ids = ['a', 'gap', 'retained', 'fourth'];
    indexed.itemById.set('fourth', { ...item, id: 'fourth', label: 'Fourth' });
    indexed.incomingLineage.set(
      item.id,
      ids.map((from) => ({ from, to: item.id, kind: 'frameworkCompaction' })),
    );
    indexed.outgoingLineage.set(
      item.id,
      ids.map((to) => ({ from: item.id, to, kind: 'frameworkCompaction' })),
    );
    const onSelectItem = vi.fn();
    const view = render(ItemDetails, { props: { indexed, item, onSelectItem } });
    const before = () => screen.getByText('Replaced items (4)');
    const after = () => screen.getByText('Successors (4)');
    const links = () =>
      screen.queryAllByRole('button', { name: /^Select (predecessor|successor) / });
    expect(links()).toHaveLength(0);
    await fireEvent.click(before());
    expect(await screen.findAllByRole('button', { name: /^Select predecessor / })).toHaveLength(4);
    expect(links()).toHaveLength(4);
    await fireEvent.click(after());
    expect(await screen.findAllByRole('button', { name: /^Select successor / })).toHaveLength(4);
    await view.rerender({ item: { ...item }, pinnedCallIndex: 3 });
    expect(links()).toHaveLength(8);
    await fireEvent.click(before());
    await waitFor(() => expect(links()).toHaveLength(4));
    await fireEvent.click(screen.getByRole('button', { name: 'Select successor Fourth' }));
    expect(onSelectItem).toHaveBeenCalledWith('fourth');
    await fireEvent.click(before());
    await waitFor(() => expect(links()).toHaveLength(8));
    await view.rerender({ item: indexed.itemById.get('a')! });
    await view.rerender({ item });
    expect(links()).toHaveLength(0);
    await fireEvent.click(after());
    await screen.findAllByRole('button', { name: /^Select successor / });
    await view.rerender({ sessionId: 'another' });
    expect(links()).toHaveLength(0);
  });
});

describe('ItemDetails compaction', () => {
  it("shows a compaction's rule, details and own call on its summary", async () => {
    const analysis = testAnalysis();
    analysis.compactions[0].details = {
      ...analysis.compactions[0].details,
      trigger: 'manual',
      instructions: 'Keep the plan',
      rule: 'preservedSegment',
      summaryCall: 2,
      messagesKept: 1,
      tokensAfter: 40,
    };
    analysis.session.source = 'claude-code';
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: ['missingHistoricalSystemPrompt'],
    };
    const indexed = indexTestAnalysis(analysis);
    const onInspectCall = vi.fn();
    render(ItemDetails, {
      props: {
        item: indexed.itemById.get('summary')!,
        indexed,
        callIndex: 3,
        pinnedCallIndex: 3,
        onInspectCall,
      },
    });
    expect(
      screen.getByText('Claude Code kept the recent messages it recorded as preserved: 1 message.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Started').nextElementSibling).toHaveTextContent(
      'By the user, with the focus “Keep the plan”',
    );
    expect(
      screen.getByText('Tokens, as Claude Code counts them').nextElementSibling,
    ).toHaveTextContent('100 before · 40 after');
    await fireEvent.click(
      screen.getByRole('button', { name: "Inspect the compaction's call (2)" }),
    );
    expect(onInspectCall).toHaveBeenCalledWith(2);
  });
});
