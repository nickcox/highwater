import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SessionBrowser from './SessionBrowser.svelte';
import type { SessionListItem } from '../api/client';
const session = (id: string, overrides: Partial<SessionListItem> = {}): SessionListItem => ({
  id,
  harness: 'pi',
  displayName: id,
  fileName: id + '.jsonl',
  workingDirectory: '/code/project',
  startedAt: null,
  modifiedAt: null,
  byteSize: 10,
  ...overrides,
});
const sessions = [
  session('pi-one', { displayName: 'First task', firstPrompt: 'Fix tests' }),
  session('codex-two', { harness: 'codex', displayName: 'Second task' }),
];
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const search = () => screen.getByRole('textbox', { name: 'Search sessions' });
const grid = () => screen.getByRole('grid', { name: 'Sessions' });
function setup(rows = sessions) {
  const onSelect = vi.fn();
  render(SessionBrowser, { props: { sessions: rows, onSelect } });
  return onSelect;
}

describe('prompt search', () => {
  const result = {
    indexed: 412,
    truncated: false,
    total: 1880,
    results: [
      {
        id: 'codex-two',
        score: -7.2,
        snippet: '…<img src=x> \uE000Fix\uE001 & \uE000tests\uE001…',
      },
    ],
  };
  const type = (value: string) => fireEvent.input(search(), { target: { value } });
  const debounce = () => vi.advanceTimersByTimeAsync(150);

  it('shows catalogue matches immediately and safely renders prompt snippets and progress', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => Response.json(result));
    vi.stubGlobal('fetch', fetchMock);
    setup();
    await type('Fix tests');
    expect(grid()).toHaveTextContent('First task');
    expect(grid()).not.toHaveTextContent('Second task');
    expect(fetchMock).not.toHaveBeenCalled();

    await debounce();
    const row = screen.getByRole('row', { name: /^Second task/ });
    expect(row).toHaveAccessibleDescription(/…<img src=x> Fix & tests\s*…/);
    expect(row.querySelector('.prompt-snippet')?.textContent).toBe('…<img src=x> Fix & tests…');
    expect(row.querySelector('img')).toBeNull();
    expect([...row.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
      'Fix',
      'tests',
    ]);
    expect(screen.getByRole('row', { name: /^First task/ })).not.toHaveAttribute(
      'aria-describedby',
    );
    expect(screen.getByText('Prompts indexed: 412 of 1,880')).toBeVisible();

    fetchMock.mockResolvedValueOnce(Response.json({ ...result, indexed: 1880 }));
    await type('Fix');
    await debounce();
    expect(screen.queryByText(/Prompts indexed/)).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: /^Second task/ })).toBeVisible();
  });

  it('reruns an open search when the index revision changes and explains capped results', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn(async () =>
        Response.json({
          ...result,
          truncated: true,
          results: Array.from({ length: 200 }, (_, i) => ({
            ...result.results[0],
            id: i ? `match-${i}` : 'codex-two',
          })),
        }),
      )
      .mockResolvedValueOnce(Response.json({ ...result, results: [] }));
    vi.stubGlobal('fetch', fetchMock);
    const props = { sessions, onSelect: vi.fn(), promptRevision: '1' };
    const { rerender } = render(SessionBrowser, { props });
    await type('orchard');
    await debounce();
    expect(screen.getByText('No sessions found.')).toBeVisible();
    await rerender({ ...props, promptRevision: '2' });
    await debounce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(search()).toHaveValue('orchard');
    expect(screen.getByRole('row', { name: /^Second task/ })).toBeVisible();
    expect(screen.getByText(/Prompt matches are limited to 200.*Add more words/)).toBeVisible();
    expect(screen.queryByText('1 session matches.')).not.toBeInTheDocument();
  });

  it('clears prompt snippets and indexing progress when the search is cleared', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => Response.json(result));
    vi.stubGlobal('fetch', fetchMock);
    setup();
    await type('Fix');
    await debounce();
    expect(screen.getByText('Prompts indexed: 412 of 1,880')).toBeVisible();
    expect(grid().querySelector('mark')).not.toBeNull();

    await type('');
    expect(screen.queryByText(/Prompts indexed/)).not.toBeInTheDocument();
    expect(grid().querySelector('.prompt-snippet')).toBeNull();
    expect(screen.getAllByRole('row')).toHaveLength(3);
    await debounce();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('remembers a 404 across index revisions and retries on a new server generation', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn(async () => Response.json(result))
      .mockResolvedValueOnce(Response.json(result))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    const props = {
      sessions,
      onSelect: vi.fn(),
      serverGeneration: 'first',
      promptRevision: '1',
    };
    const { rerender } = render(SessionBrowser, { props });
    await type('Fix');
    await debounce();
    expect(screen.getByText('Prompts indexed: 412 of 1,880')).toBeVisible();
    await type('Fix tests');
    await debounce();
    expect(screen.queryByText(/Prompts indexed/)).not.toBeInTheDocument();
    expect(grid()).toHaveTextContent('First task');
    expect(grid()).not.toHaveTextContent('Second task');
    await rerender({ ...props, promptRevision: '2' });
    expect(screen.getByText(/Prompt search is off/)).toBeVisible();
    expect(search()).toHaveAttribute('placeholder', 'Search title, project, branch, model or ID');
    await type('Second');
    await debounce();
    expect(grid()).toHaveTextContent('Second task');
    expect(grid().querySelector('mark')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await rerender({ ...props, serverGeneration: 'second', promptRevision: '2' });
    await debounce();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.queryByText(/Prompt search is off/)).not.toBeInTheDocument();
    expect(grid().querySelector('mark')).not.toBeNull();
  });

  it('aborts a stale request and ignores its response even if it completes later', async () => {
    vi.useFakeTimers();
    let resolveStale!: (response: Response) => void;
    const staleResponse = new Promise<Response>((resolve) => (resolveStale = resolve));
    const fetchMock = vi
      .fn(async (_url: string, _options: RequestInit) =>
        Response.json({ ...result, indexed: 1880, results: [] }),
      )
      .mockReturnValueOnce(staleResponse);
    vi.stubGlobal('fetch', fetchMock);
    setup();
    await type('Fix');
    await debounce();
    await type('Fix tests');
    expect(fetchMock.mock.calls[0][1].signal?.aborted).toBe(true);
    await debounce();
    resolveStale(Response.json(result));
    await vi.advanceTimersByTimeAsync(0);
    expect(grid()).toHaveTextContent('First task');
    expect(grid()).not.toHaveTextContent('Second task');
    expect(screen.queryByText(/Prompts indexed/)).not.toBeInTheDocument();

    await type('   ');
    await debounce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each(['network', '500', 'invalid response'])(
    'uses catalogue matches on %s failure',
    async (failure) => {
      vi.useFakeTimers();
      const fetchMock = vi.fn(async () => {
        if (failure === 'network') throw new TypeError('Network error');
        return failure === '500' ? new Response(null, { status: 500 }) : Response.json({});
      });
      vi.stubGlobal('fetch', fetchMock);
      setup();
      await type('Fix tests');
      await debounce();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(grid()).toHaveTextContent('First task');
      expect(grid()).not.toHaveTextContent('Second task');
      expect(
        screen.getByText(
          'Prompt search failed. Only titles and other catalogue fields were searched.',
        ),
      ).toBeVisible();
      expect(screen.queryByText(/Prompts indexed/)).not.toBeInTheDocument();
    },
  );
});

describe('session table control', () => {
  it('navigates between search and rows and opens the selected session', async () => {
    const onSelect = setup();
    await fireEvent.input(search(), { target: { value: 't' } });
    expect(search()).toHaveValue('t');
    await fireEvent.keyDown(search(), { key: 'ArrowDown' });
    expect(grid()).toHaveFocus();
    await fireEvent.keyDown(grid(), { key: 'ArrowUp' });
    expect(search()).toHaveFocus();
    await fireEvent.keyDown(search(), { key: 'ArrowDown' });
    await fireEvent.keyDown(grid(), { key: 's' });
    expect(search()).toHaveFocus();
    expect(search()).toHaveValue('ts');
    await fireEvent.input(search(), { target: { value: 'Second' } });
    await fireEvent.keyDown(search(), { key: 'ArrowDown' });
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(
      'codex-two',
      expect.objectContaining({ search: 'Second' }),
    );
  });
  it('does not treat modifiers or composing keys as printable search, and accepts composition text', async () => {
    setup();
    await fireEvent.keyDown(grid(), { key: 'a', ctrlKey: true });
    expect(search()).toHaveValue('');
    await fireEvent.keyDown(grid(), { key: 'a', isComposing: true });
    expect(search()).toHaveValue('');
    const control = grid();
    await fireEvent.compositionStart(control);
    await fireEvent.compositionEnd(control, { data: '日本' });
    expect(search()).toHaveValue('日本');
  });
  it('clears the agent filter but not child sessions', async () => {
    setup();
    await fireEvent.change(screen.getByRole('combobox', { name: 'Agent' }), {
      target: { value: 'codex' },
    });
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Child sessions' }));
    await fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    expect(screen.getByRole('combobox', { name: 'Agent' })).toHaveValue('all');
    expect(screen.getByRole('checkbox')).toBeChecked();
  });
  it('shows no-match text and clears the only search', async () => {
    setup();
    await fireEvent.input(search(), { target: { value: 'absent' } });
    expect(screen.getByText('No sessions found.')).toBeVisible();
    expect(screen.queryByText('0 sessions match.')).not.toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search()).toHaveValue('');
  });
  it('combines costs and preserves narrow separators and distinct references', async () => {
    const total = (usd: number): SessionListItem['total'] => ({
      kind: 'estimate',
      summary: {
        billed: { low: usd, high: usd, calls: 1 },
        apiEquivalent: { low: null, high: null, calls: 0 },
        unknownCalls: 0,
        failedAttemptCalls: 0,
      },
    });
    const rows = [
      session('pi-one', { firstPrompt: 'Prompt', harness: 'opencode', total: total(3) }),
      session('child', {
        parentReference: 'pi-one',
        harness: 'opencode',
        total: total(1),
      }),
      session('empty'),
    ];
    const onSelect = setup([...rows, rows[0]]);
    expect(grid()).toHaveTextContent('$4.00');
    expect(
      [...grid().querySelectorAll('.narrow-project')].map((span) =>
        span.parentElement?.textContent?.trim(),
      ),
    ).toEqual(['project', 'project · Prompt']);
    await fireEvent.click(grid().querySelector('[data-session-id="pi-one"]')!);
    expect(onSelect).toHaveBeenCalledWith('pi-one', expect.objectContaining({ search: '' }));
  });
});

it('keeps keyboard selection on the same session when call figures reorder the rows', async () => {
  vi.stubGlobal('localStorage', {
    getItem: () =>
      JSON.stringify({
        version: 1,
        sort: { key: 'calls', direction: 'desc' },
      }),
    setItem: vi.fn(),
  });
  const onSelect = vi.fn();
  const props = { sessions, onSelect };
  const { rerender } = render(SessionBrowser, { props });
  await fireEvent.keyDown(search(), { key: 'ArrowDown' });
  const active = grid().getAttribute('aria-activedescendant');
  expect(document.getElementById(active!)?.dataset.sessionId).toBe('codex-two');
  await rerender({
    ...props,
    sessions: [
      { ...sessions[0], calls: { count: 9, models: [], peakInput: null } },
      { ...sessions[1], calls: { count: 1, models: [], peakInput: null } },
    ],
  });
  expect(grid().querySelector('tbody tr')?.getAttribute('data-session-id')).toBe('pi-one');
  expect(grid()).toHaveFocus();
  expect(grid()).toHaveAttribute('aria-activedescendant', active);
  await fireEvent.keyDown(grid(), { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith(
    'codex-two',
    expect.objectContaining({ sort: { key: 'calls', direction: 'desc' } }),
  );
});

it('shows figures progress, unavailable values and the reason for a partial total', async () => {
  const rows = [
    session('parent', {
      calls: { count: 2, peakInput: 100, models: [] },
      total: {
        kind: 'estimate',
        summary: {
          billed: { low: 1, high: 1, calls: 1 },
          apiEquivalent: { low: null, high: null, calls: 0 },
          unknownCalls: 1,
          failedAttemptCalls: 0,
        },
      },
    }),
    session('child', { parentReference: 'parent', calls: null, total: null }),
    session('unavailable', { calls: null, total: null }),
    session('pending'),
  ];
  const props = {
    sessions: rows,
    onSelect: vi.fn(),
    figures: { enabled: true, checked: 3, total: 4 },
  };
  const { rerender } = render(SessionBrowser, { props });
  expect(screen.getByText('Figures checked for 3 of 4 sessions.')).toBeVisible();
  expect(screen.getByRole('row', { name: /^pending/ })).toHaveTextContent('Pending');
  expect(screen.getByRole('row', { name: /^unavailable/ })).toHaveTextContent('Unavailable');
  const parent = screen.getByRole('row', { name: /^parent/ });
  expect(parent).toHaveAccessibleName(/\(Partial\)/);
  expect(parent).toHaveAccessibleDescription(
    /Includes 1 child session.*1 call without a price.*1 session without cost figures/,
  );
  expect(screen.getByText(/Includes 1 child session.*1 call without a price/)).toBeVisible();
  await fireEvent.change(screen.getByRole('combobox', { name: 'Cost' }), {
    target: { value: 'unknown' },
  });
  expect(screen.queryByRole('row', { name: /^pending/ })).not.toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Duration' }));
  await rerender({ ...props, figures: { enabled: false, checked: 0, total: 4 } });
  expect(screen.getByText('Statistics are disabled (--no-session-figures).')).toBeVisible();
  for (const name of ['Cost', 'Model', 'Calls', 'Peak recorded input', 'Duration']) {
    expect(screen.queryByRole('columnheader', { name })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name })).not.toBeInTheDocument();
  }
  expect(screen.getByRole('columnheader', { name: /Last changed/ })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  expect(screen.getByRole('row', { name: /^pending/ })).not.toHaveTextContent('Pending');
});

it('shows the fork generation in the parent label', async () => {
  setup([
    session('pi-one', { displayName: 'Review (fork) (fork) (fork)' }),
    session('child', { parentReference: 'pi-one' }),
  ]);
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Child sessions' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Title' }));
  expect(screen.getByText('child of Review (fork ×3)')).toBeVisible();
  await fireEvent.click(screen.getByRole('checkbox', { name: 'Child sessions' }));
});

it('orders the filter controls with a hidden search label first', async () => {
  setup();
  const filters = grid().closest('[role="region"]')!.querySelector('.filters')!;
  expect(
    [...filters.querySelectorAll('label, button.clear')].map((control) =>
      control.matches('.search-field')
        ? 'Search'
        : (control.querySelector('select')?.getAttribute('aria-label') ??
          control.textContent?.trim()),
    ),
  ).toEqual([
    'Search',
    'Agent',
    'Project',
    'Model',
    'Changed',
    'Cost',
    'Child sessions',
    'Clear filters',
  ]);
  expect(filters.querySelector('.search-field .visually-hidden')).toHaveTextContent('Search');
});

it('ignores saved filters on arrival and writes only sort and child sessions', async () => {
  const sort = { key: 'title', direction: 'asc' };
  const stored = {
    version: 1,
    sort,
    includeChildren: true,
    search: 'absent',
    harness: 'codex',
    project: 'project',
    changed: 'today',
    cost: 'over20',
  };
  const storage = { getItem: vi.fn(() => JSON.stringify(stored)), setItem: vi.fn() };
  vi.stubGlobal('localStorage', storage);
  try {
    setup();
    expect(search()).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Agent' })).toHaveValue('all');
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Changed' })).toHaveValue('any');
    expect(screen.getByRole('combobox', { name: 'Cost' })).toHaveValue('any');
    expect(screen.getByRole('checkbox', { name: 'Child sessions' })).toBeChecked();
    expect(screen.getByRole('columnheader', { name: /Title/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await fireEvent.input(search(), { target: { value: 'absent' } });
    expect(storage.setItem).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Child sessions' }));
    const calls = storage.setItem.mock.calls;
    expect(JSON.parse(calls[calls.length - 1][1])).toEqual({
      version: 1,
      sort,
      includeChildren: false,
    });
  } finally {
    vi.unstubAllGlobals();
  }
});
