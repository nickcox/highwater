import { describe, it, expect } from 'vitest';
import type { SessionListItem } from './api/client';
import {
  defaults,
  formatDuration,
  harnessOf,
  pickerFirstPrompt,
  restore,
  matches,
  browserEntries,
  models,
  activeFilters,
  clearFilters,
  projects,
  projectOf,
  projectBranchLine,
  branchTooltip,
} from './session-browser';
import { harnessName, pickerTitle } from './session-label';
const session = (id: string, overrides: Partial<SessionListItem> = {}): SessionListItem => ({
  id,
  displayName: id,
  fileName: id + '.jsonl',
  workingDirectory: '/code/traffic-apps',
  startedAt: '2026-01-01T00:00:00Z',
  modifiedAt: '2026-01-02T00:00:00Z',
  byteSize: 10,
  ...overrides,
});
const calls = (count: number, peakInput: number | null, ...models: [string, number][]) => ({
  count,
  peakInput,
  models: models.map(([model, calls]) => ({ model, calls })),
});
const total = (usd: number, high = usd, unknownCalls = 0) => ({
  kind: 'estimate' as const,
  summary: {
    billed: { low: null, high: null, calls: 0 },
    apiEquivalent: { low: usd, high, calls: 1 },
    unknownCalls,
    failedAttemptCalls: 0,
  },
});
function row(id: string, sessions: SessionListItem[], includeChildren = false) {
  return browserEntries(sessions, { ...defaults(), includeChildren }).find(
    (entry) => entry.session.id === id,
  )!;
}

describe('session browser', () => {
  it('uses recorded activity for duration and sorts pending and unknown durations after known values', () => {
    const copied = session('copied', { modifiedAt: '2026-12-11T00:00:00Z', calls: null });
    const pending = session('pending', { modifiedAt: '2026-12-12T00:00:00Z' });
    const recent = session('recent', { lastActivityAt: '2026-01-01T00:02:00Z' });
    expect(formatDuration(copied)).toBe('Unknown');
    expect(formatDuration(pending)).toBe('Pending');
    expect(formatDuration(recent)).toBe('2 min');
    expect(formatDuration({ ...recent, startedAt: '2026-02-01T00:00:00Z' })).toBe('Unknown');
    expect(formatDuration({ ...recent, lastActivityAt: recent.startedAt! })).toBe('0 min');
    for (const direction of ['asc', 'desc'] as const) {
      const state = { ...defaults(), sort: { key: 'duration', direction } } as const;
      expect(browserEntries([copied, pending, recent], state).map((row) => row.session.id)).toEqual(
        ['recent', 'pending', 'copied'],
      );
    }
  });
  it('infers an agent from the catalogue reference only for filtering', () => {
    const row = session('vscode-copilot-example');
    expect(harnessOf(row)).toBe('vscode-copilot');
    expect(harnessName(row)).toBe('Pi');
  });

  it('counts repeated fork markers and removes Markdown heading marks from the first prompt', () => {
    const row = session('one', {
      displayName: 'Review (fork) (fork) (fork)',
      firstPrompt: '## Review',
    });
    expect(pickerTitle(row)).toBe('Review (fork ×3)');
    expect(pickerTitle({ ...row, displayName: 'Review (fork)' })).toBe('Review (fork)');
    expect(pickerFirstPrompt(row)).toBe('Review');
    expect(pickerFirstPrompt({ ...row, firstPrompt: '#123' })).toBe('#123');
  });
  it('shows recorded branches without changing project grouping', () => {
    const s = session('a', { gitBranch: 'topic', gitBranches: ['main', 'topic'] });
    expect(projectBranchLine(s)).toBe('traffic-apps · topic');
    expect(branchTooltip(s)).toBe('main\ntopic');
    expect(matches(s, 'main')).toBe(true);
    expect(matches(s, 'topic')).toBe(true);
    expect(projects([s, session('b')])).toHaveLength(1);
    expect(projectBranchLine(session('a'))).toBe('traffic-apps');
    expect(branchTooltip(session('a'))).toBeUndefined();
    expect(projectBranchLine(session('a', { workingDirectory: null, gitBranch: 'topic' }))).toBe(
      'topic',
    );
  });
  it('matches words across fields in any order', () => {
    expect(
      matches(
        session('a', { displayName: 'Repository review', firstPrompt: 'Fix failing tests' }),
        'TRAFFIC tests review',
      ),
    ).toBe(true);
    expect(matches(session('a'), 'missing traffic')).toBe(false);
  });
  it('restores defensively without search', () => {
    expect(restore('{')).toEqual(defaults());
    expect(restore(JSON.stringify({ version: 2, cost: 'over1' }))).toEqual(defaults());
    expect(
      restore(
        JSON.stringify({ version: 1, search: 'secret', sort: { key: 'cost', direction: 'asc' } }),
      ).search,
    ).toBe('');
  });
  it('counts and clears only browser filters', () => {
    const s = {
      ...defaults(),
      harness: 'codex' as const,
      includeChildren: true,
      search: 'word',
      cost: 'over1' as const,
    };
    expect(activeFilters(s)).toBe(2);
    expect(clearFilters(s)).toMatchObject({
      harness: 'all',
      includeChildren: true,
      search: '',
      cost: 'any',
    });
  });
  it('lists projects and handles missing directories', () => {
    expect(projectOf(session('a', { workingDirectory: 'C:\\code\\project\\' }))).toBe('project');
    expect(projects([session('a'), session('b')])[0].count).toBe(2);
    expect(projectOf(session('a', { workingDirectory: null }))).toBeNull();
  });
  it.each(['claude-code', 'opencode'] as const)(
    'adds descendant costs for %s, preserving ranges and missing costs',
    (harness) => {
      const a = session('a', { harness, total: total(3, 4) });
      const b = session('b', { harness, parentReference: 'a', total: total(1) });
      const c = session('c', {
        harness,
        parentReference: 'b',
        total: total(0.5, 0.5, 1),
      });
      const d = session('d', { harness, parentReference: 'c' });
      expect(row('a', [a, b, c])).toMatchObject({
        amount: 4.5,
        costValue: '$4.50–$5.50 (Partial)',
        note: 'Includes 2 child sessions',
      });
      expect(row('a', [a, b, c, d]).costTitle).toContain('1 session without cost figures');
      expect(row('a', [a, b, c], true).costValue).toBe('$3.00–$4.00');
      expect(row('z', [session('z', { total: total(0) })], true).costValue).toBe('$0.00');
    },
  );
  it('distinguishes unknown from pending', () => {
    const a = session('a', { total: null }),
      b = session('b');
    expect(
      browserEntries([a, b], { ...defaults(), cost: 'unknown' }).map((e) => e.session.id),
    ).toEqual(['a']);
    expect(row('a', [a, b])).toMatchObject({ costValue: 'Unknown', costState: 'unknown' });
    expect(row('b', [a, b])).toMatchObject({ costValue: 'Pending', costState: 'pending' });
  });
  it('sorts missing values last in both directions', () => {
    const a = session('a', { total: total(2) }),
      b = session('b');
    for (const direction of ['asc', 'desc'] as const)
      expect(
        browserEntries([b, a], { ...defaults(), sort: { key: 'cost', direction } }).map(
          (e) => e.session.id,
        ),
      ).toEqual(['a', 'b']);
  });
  it('retains ancestors of a matching child and changes tree order for other sorts', () => {
    const a = session('a'),
      b = session('b', { parentReference: 'a', displayName: 'needle' });
    expect(
      browserEntries([b, a], { ...defaults(), includeChildren: true, search: 'needle' }).map(
        (e) => e.depth,
      ),
    ).toEqual([0, 1]);
    expect(
      browserEntries([b, a], {
        ...defaults(),
        includeChildren: true,
        sort: { key: 'title', direction: 'asc' },
      }).every((e) => e.depth === 0),
    ).toBe(true);
  });
  it('combines catalogue and prompt matches in table order and applies the other filters', () => {
    const catalogue = session('a', { displayName: 'Release catalogue' });
    const prompt = session('b', {
      displayName: 'Build',
      harness: 'codex',
      calls: { count: 1, peakInput: null, models: [{ model: 'gpt', calls: 1 }] },
    });
    const other = session('c');
    const sessions = [catalogue, other, prompt];
    const state = {
      ...defaults(),
      search: 'release',
      sort: { key: 'title', direction: 'desc' } as const,
    };
    const hits = new Map([
      ['b', '…release…'],
      ['unlisted', '…release…'],
    ]);
    const rows = browserEntries(sessions, state, undefined, hits);
    expect(rows.map(({ session, promptSnippet }) => [session.id, promptSnippet])).toEqual([
      ['a', undefined],
      ['b', '…release…'],
    ]);
    for (const filters of [{ harness: 'codex' }, { model: 'gpt' }] as const)
      expect(
        browserEntries(sessions, { ...state, ...filters }, undefined, hits).map(
          ({ session }) => session.id,
        ),
      ).toEqual(['b']);
  });
  it('keeps the parent of a prompt match and only shows the matched child snippet when visible', () => {
    const parent = session('a');
    const child = session('b', { parentReference: 'a' });
    const grandchild = session('c', { parentReference: 'b' });
    const sessions = [grandchild, child, parent];
    const hits = new Map([['c', '…release…']]);
    const state = { ...defaults(), search: 'release' };
    const rows = (includeChildren: boolean) =>
      browserEntries(sessions, { ...state, includeChildren }, undefined, hits).map(
        ({ session, promptSnippet }) => [session.id, promptSnippet],
      );
    expect(rows(false)).toEqual([['a', undefined]]);
    expect(rows(true)).toEqual([
      ['a', undefined],
      ['b', undefined],
      ['c', '…release…'],
    ]);
  });
  it('uses combined costs and local midnight for filters', () => {
    const a = session('a', { total: total(0.5) }),
      b = session('b', { parentReference: 'a', total: total(1) });
    expect(browserEntries([a, b], { ...defaults(), cost: 'over1' })).toHaveLength(1);
    expect(
      browserEntries([a], { ...defaults(), changed: 'today' }, new Date('2026-01-03T12:00:00Z')),
    ).toHaveLength(0);
  });
});

it('counts each cyclic descendant once and does not include rows with absent parents', () => {
  const a = session('a', { parentReference: 'b', calls: calls(2, 100), total: total(1) });
  const b = session('b', { parentReference: 'a', calls: calls(3, 200), total: total(2) });
  const orphan = session('orphan', {
    parentReference: 'missing',
    calls: calls(7, 300),
    total: total(4),
  });
  const rows = browserEntries([a, b, orphan], { ...defaults(), includeChildren: false });
  expect(rows.find((row) => row.session.id === 'a')).toMatchObject({
    calls: calls(5, 200),
    amount: 3,
    note: 'Includes 1 child session',
  });
  expect(rows.find((row) => row.session.id === 'orphan')).toMatchObject({
    calls: calls(7, 300),
    amount: 4,
    note: '',
  });
});

it('omits an empty child session note and uses singular for one descendant', () => {
  const parent = session('a', { total: total(3) });
  expect(row('a', [parent]).note).toBe('');
  const child = session('b', { parentReference: 'a' });
  expect(row('a', [parent, child]).note).toBe('Includes 1 child session');
  expect(row('a', [parent, child, session('c', { parentReference: 'b' })]).note).toBe(
    'Includes 2 child sessions',
  );
});

it('restores only sort and child sessions from older values containing filters', () => {
  const sort = { key: 'title' as const, direction: 'asc' as const };
  const old = {
    ...defaults(),
    version: 1,
    sort,
    includeChildren: true,
    search: 'old search',
    harness: 'codex',
    project: 'project',
    changed: 'today',
    cost: 'over20',
  };
  expect(restore(JSON.stringify(old))).toEqual({ ...defaults(), sort, includeChildren: true });
});

it("adds descendants' calls to a parent row only with child sessions hidden", () => {
  const parent = session('p', { calls: calls(10, 5000, ['opus', 9], ['haiku', 1]) });
  const child = session('c', {
    parentReference: 'p',
    calls: calls(4, 9000, ['haiku', 4]),
  });
  const grandchild = session('g', { parentReference: 'c', calls: undefined });
  const all = [parent, child, grandchild];
  expect(row('p', all, true)).toMatchObject({ calls: parent.calls, callsNote: '' });
  expect(row('p', all, true)).not.toHaveProperty('callsMissing');
  expect(row('p', all)).toMatchObject({
    calls: calls(14, 9000, ['opus', 9], ['haiku', 5]),
    callsNote: 'Includes 2 child sessions; 1 without call figures',
    callsMissing: '1 session without call figures',
  });
  const pending = session('q', { calls: undefined });
  const unavailable = session('u', { parentReference: 'q', calls: null });
  expect(row('q', [pending, unavailable]).calls).toBeUndefined();
  expect(
    row('n', [session('n', { calls: null }), { ...unavailable, parentReference: 'n' }]).calls,
  ).toBeNull();
});

it('filters by any model a row used, sorts by its main model and searches model names', () => {
  const parent = session('p', { calls: calls(3, 10, ['opus', 3]) });
  const child = session('c', { parentReference: 'p', calls: calls(2, 20, ['haiku', 2]) });
  const other = session('o', { calls: calls(5, 30, ['haiku', 5]) });
  const big = session('b', { calls: calls(9, 40, ['haiku', 8], ['opus', 1]) });
  const none = session('n');
  const all = [parent, child, other, big, none];
  expect(models(all)).toEqual([
    { model: 'haiku', count: 3 },
    { model: 'opus', count: 2 },
  ]);
  const ids = (state: Partial<ReturnType<typeof defaults>>) =>
    browserEntries(all, { ...defaults(), ...state }).map((e) => e.session.id);
  expect(ids({ model: 'haiku' })).toEqual(['b', 'o', 'p']);
  expect(ids({ model: 'haiku', includeChildren: true })).toEqual(['b', 'o', 'p', 'c']);
  expect(ids({ model: 'missing' })).toHaveLength(4);
  expect(ids({ search: 'OPUS' })).toEqual(['b', 'p']);
  expect(ids({ sort: { key: 'model', direction: 'asc' } })).toEqual(['o', 'b', 'p', 'n']);
  expect(ids({ sort: { key: 'calls', direction: 'desc' } })).toEqual(['b', 'o', 'p', 'n']);
  expect(ids({ sort: { key: 'peak', direction: 'desc' } })).toEqual(['b', 'o', 'p', 'n']);
  expect(activeFilters({ ...defaults(), model: 'opus' })).toBe(1);
  expect(clearFilters({ ...defaults(), model: 'opus' }).model).toBeNull();
  expect(
    restore(JSON.stringify({ version: 1, sort: { key: 'peak', direction: 'asc' } })).sort.key,
  ).toBe('peak');
});
