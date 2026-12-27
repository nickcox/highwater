import { afterEach, expect, it, vi } from 'vitest';
import {
  StatisticsError,
  type Report,
  type StatisticsRequest,
  type Status,
} from '../api/statistics';
import { catalogueResponse, report, row } from '../testing/home';
import { defaultHome, homeHash } from './home-link';
import { homeHistory } from './home-history';
import { Home, visit } from './home.svelte';

function harness(initial = visit(defaultHome('day'))) {
  const calls: {
    request: StatisticsRequest;
    signal: AbortSignal;
    resolve: (value: Report | Status) => void;
    reject: (e: Error) => void;
  }[] = [];
  const save = vi.fn();
  const home = new Home(
    initial,
    vi.fn(),
    save,
    (request, signal) =>
      new Promise((resolve, reject) => calls.push({ request, signal, resolve, reject })),
  );
  const latest = () => calls[calls.length - 1];
  async function finish(response: Status | Report = report(latest().request)) {
    latest().resolve(response);
    await Promise.resolve();
  }
  async function reject(code?: StatisticsError['code']) {
    latest().reject(code ? new StatisticsError(code) : new TypeError('Failed to fetch'));
    await Promise.resolve();
  }
  home.start();
  return { home, calls, latest, finish, reject, save };
}
afterEach(() => vi.useRealTimers());

it('keeps the selected dates, filters and sort through a missing calendar and pending recovery', async () => {
  const initial = visit(defaultHome('day'));
  initial.view.filters = { model: 'saved', provider: 'opaque', project: 'p7k2' };
  initial.view.selection = { interval: '2026-06-02' };
  initial.list = { ...initial.list, sort: 'cost', ascending: true, over: 5, changedToday: true };
  const { home, latest, finish, calls } = harness(initial);
  await finish();
  expect(home.chart).toBeDefined();
  home.retry();
  await finish(catalogueResponse(latest().request, 'bad', false));
  expect(home.blocked).toEqual(['model', 'provider', 'cost', 'Today']);
  expect(home.chart).toBeUndefined();
  expect(home.report).toBeUndefined();
  expect(home.sessions).toBeUndefined();
  void home.poll();
  await finish(catalogueResponse(latest().request, 'bad', false));
  expect(calls).toHaveLength(3);
  void home.poll();
  const pending = {
    ...catalogueResponse({ statusOnly: true }, 'waiting'),
    status: 'pending' as const,
  };
  await finish(pending);
  await finish(pending);
  expect(home.catalogue).toBeUndefined();
  void home.poll();
  await finish(report({}, 'back'));
  expect(latest().request).toMatchObject({
    ...initial.view.filters,
    ...initial.view.dates,
    ...initial.view.selection,
    list: initial.list,
  });
  await finish(report(latest().request, 'back'));
  expect(home.sessions?.matches).toBe(1);
  expect(home.chart).toBeDefined();
  home.dispose();
});

it('clears only unsupported restrictions and retries missing catalogue rows after a disconnect', async () => {
  const initial = visit(defaultHome('day'));
  initial.view.filters = { model: 'saved', agent: 'pi', project: 'p7k2' };
  initial.list = { ...initial.list, text: 'task', unknownCost: true, changedToday: true };
  const { home, latest, finish, reject } = harness(initial);
  await finish(catalogueResponse(latest().request));
  expect(home.blocked).toEqual(['model', 'cost']);
  home.clearUnsupported();
  expect(latest().request).toMatchObject({
    agent: 'pi',
    project: 'p7k2',
    list: { changedToday: true, text: 'task' },
  });
  expect(latest().request.model).toBeUndefined();
  expect(latest().request.list?.unknownCost).toBeUndefined();
  await finish(catalogueResponse(latest().request));
  expect(home.listSettled).toBe(true);
  home.page(50);
  await reject();
  expect(home.offline).toBe(true);
  expect(home.sessions).toBeUndefined();
  void home.poll();
  await finish(catalogueResponse(latest().request));
  expect(latest().request.sessions?.offset).toBe(50);
  await finish(catalogueResponse(latest().request));
  expect(home.sessionsOffset).toBe(50);
  void home.poll();
  await reject('unavailable');
  expect(home.publication).toBeUndefined();
  expect(home.sessions).toBeUndefined();
  home.dispose();
});

it.each([
  '{',
  'x'.repeat(4097),
  '{"version":2,"includeChildren":true}',
  '{"version":1,"sort":{"key":"missing","direction":"asc"}}',
  '{"version":1,"sort":{"key":"cost","direction":"invalid"}}',
])('ignores invalid saved session preferences (%#)', (raw) => {
  vi.stubGlobal('localStorage', { getItem: () => raw });
  try {
    expect(homeHistory().fresh().list).toEqual({
      sort: 'changed',
      ascending: false,
      tree: true,
      text: '',
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([false, true])('remembers only sort and grouping (storage blocked: %s)', (blocked) => {
  const key = 'highwater.sessionBrowser.v1';
  const storage = new Map([
    [
      key,
      JSON.stringify({
        version: 1,
        sort: { key: 'harness', direction: 'asc' },
        includeChildren: true,
        search: 'private',
        project: 'old',
        cost: 'over1',
      }),
    ],
  ]);
  const available = () => {
    if (blocked) throw new Error('blocked');
    return storage;
  };
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => available().get(k),
    setItem: (k: string, v: string) => available().set(k, v),
  });
  vi.stubGlobal('fetch', async () => Response.json(report()));
  const visits = homeHistory();
  const home = visits.start(visits.fresh(), vi.fn());
  try {
    expect(home.current.list).toEqual(
      blocked
        ? { sort: 'changed', ascending: false, tree: true, text: '' }
        : { sort: 'agent', ascending: true, tree: false, text: '' },
    );
    home.setList({
      sort: 'cost',
      ascending: false,
      tree: !home.current.list.tree,
      text: 'secret',
      over: 5,
    });
    expect(home.current.list.sort).toBe('cost');
    if (!blocked) {
      expect(JSON.parse(storage.get(key)!)).toEqual({
        version: 1,
        sort: { key: 'cost', direction: 'desc' },
        includeChildren: false,
      });
      expect(homeHistory().parse(homeHash(home.current.view))?.list).toEqual({
        sort: 'cost',
        ascending: false,
        tree: true,
        text: '',
      });
    }
  } finally {
    home.dispose();
    vi.unstubAllGlobals();
  }
});

it('clears filters in one request without changing the selected interval or list preferences', async () => {
  const initial = visit(defaultHome('day'));
  initial.view.selection = { interval: '2026-06-02' };
  initial.view.filters = { agent: 'a', project: 'p', model: 'm', provider: 'v' };
  initial.list = {
    text: 'query',
    sort: 'agent',
    ascending: true,
    tree: false,
    changedToday: true,
    unknownCost: true,
  };
  const { home, finish, calls, latest } = harness(initial);
  await finish();
  const before = calls.length;
  expect(home.sessions).toBeDefined();
  const choices = home.report?.options;
  home.clearFilters();
  expect(home.sessions).toBeUndefined();
  expect(home.report?.options).toBe(choices);
  expect(calls).toHaveLength(before + 1);
  expect(home.current.view).toEqual({ ...initial.view, filters: {} });
  expect(latest().request.interval).toBe('2026-06-02');
  expect(latest().request.list).toEqual({ text: '', sort: 'agent', ascending: true, tree: false });
  home.dispose();
});

it('keeps own cost and date filters on child requests', async () => {
  const { home, finish, latest } = harness();
  await finish();
  const { chart, report } = home;
  home.setList({ over: 0.3, changedToday: true, text: 'typed', sort: 'calls' });
  expect(latest().request.chart?.limit).toBe(0);
  expect(latest().request.groups?.limit).toBe(0);
  await finish(tree('r1', 'filtered', 'parent'));
  home.expand('parent');
  expect(home.chart).toBe(chart);
  expect(home.report?.figures).toBe(report?.figures);
  expect(latest().request.list).toMatchObject({
    parent: 'parent',
    tree: true,
    over: 0.3,
    changedToday: true,
    text: 'typed',
  });
  home.dispose();
});

function tree(revision = 'r1', listRevision = revision + '-all', ...parents: string[]) {
  const response = report({}, revision);
  response.listRevision = listRevision;
  response.sessions = {
    total: parents.length,
    matches: parents.length,
    items: parents.map((id) => ({ ...row(id, id), children: 1 })),
  };
  return response;
}

it('preserves outstanding chart, group and project requests during list changes and index progress', async () => {
  const { home, latest, finish } = harness();
  home.setView({ filters: { project: 'p7k2' } });
  await finish({ ...report(), selectedOptions: { project: 512 } });
  const label = latest();
  expect(label.request.options).toEqual({ offset: 512, limit: 1 });
  const chart = home.fetchPage({ kind: 'chart' }, 128);
  const delayed = latest();
  home.setList({ sort: 'cost' });
  const list = latest();
  const groups = home.fetchPage({ kind: 'groups' }, 128);
  const groupPage = latest();
  expect(home.pages.chart).toEqual({ offset: 128 });
  home.setList({ text: 'private' });
  expect(list.signal.aborted).toBe(true);
  await finish();
  void home.poll();
  await finish({ ...report(), listRevision: 'index' });
  const rows = latest();
  expect(rows.request.listRevision).toBe('index');
  const choices = home.fetchPage({ kind: 'choices', dimension: 'agent' });
  const agent = latest();
  for (const page of [label, delayed, groupPage, agent]) {
    expect(page.signal.aborted).toBe(false);
    expect(page.request.revision).toBe('r1');
    expect(page.request).not.toHaveProperty('list');
    expect(page.request).not.toHaveProperty('listRevision');
    page.resolve(report());
  }
  await Promise.all([chart, groups, choices]);
  expect(home.chart?.offset).toBe(128);
  expect(home.pages.groups.data?.groups).toEqual(report().groups);
  expect(home.current.projectLabel).toBe('Atlas');
  expect(home.pages['choices:agent'].data?.options).toBeDefined();
  rows.resolve({ ...report(), listRevision: 'index' });
  await vi.waitFor(() => expect(home.sessions).toBeDefined());
  expect(home.chart?.offset).toBe(128);
  home.dispose();
});

it('refreshes only rows when an index poll overtakes a slow sort', async () => {
  const { home, latest, finish } = harness();
  await finish();
  const chart = home.chart;
  const pending = home.fetchPage({ kind: 'groups' }, 128);
  const groups = latest();
  home.setList({ sort: 'cost' });
  const sort = latest();
  const poll = home.poll();
  await finish({ ...report(), listRevision: 'index' });
  await poll;
  sort.resolve(report());
  await vi.waitFor(() => expect(latest().request.listRevision).toBe('index'));
  expect(home.sessions).toBeUndefined();
  expect(home.chart).toBe(chart);
  expect(groups.signal.aborted).toBe(false);
  groups.resolve(report());
  await pending;
  expect(home.pages.groups.data?.groups).toBeDefined();
  await finish({ ...report(), listRevision: 'index' });
  expect(home.sessions).toBeDefined();
  home.dispose();
});

it('recovers an invalid session offset without changing the visible chart or refetching groups', async () => {
  const { home, latest, finish } = harness();
  await finish();
  const chart = home.chart;
  home.page(50);
  latest().reject(new StatisticsError('invalidPage'));
  await vi.waitFor(() => expect(latest().request.sessions?.offset).toBe(0));
  expect(latest().request.chart?.limit).toBe(0);
  expect(latest().request.groups?.limit).toBe(0);
  await finish();
  expect(home.chart).toBe(chart);
  home.dispose();
});

it('keeps the chart offset when only the session page disappeared', async () => {
  const { home, latest, finish } = harness({
    ...visit(defaultHome('day')),
    offset: 100,
    chartOffset: 128,
  });
  latest().reject(new StatisticsError('invalidPage'));
  await vi.waitFor(() => expect(latest().request.chart?.offset).toBe(0));
  latest().reject(new StatisticsError('invalidPage'));
  await vi.waitFor(() => expect(latest().request.sessions?.offset).toBe(0));
  expect(latest().request.chart?.offset).toBe(128);
  await finish(longReport(128));
  expect(home.chart?.offset).toBe(128);
  home.dispose();
});

it('stops retrying if even the request without the rejected search is too large', async () => {
  const initial = visit(defaultHome('day'));
  initial.list.text = 'x'.repeat(17000);
  const { home, latest, calls, reject } = harness(initial);
  await reject('tooLarge');
  expect(latest().request.list).toBeUndefined();
  expect(latest().request.sessions?.limit).toBe(0);
  await reject('tooLarge');
  expect(calls).toHaveLength(2);
  expect(home.busy).toBe(false);
  expect(home.error).toBe('tooLarge');
  home.dispose();
});

it('a poll rejecting an oversized query stops later polls sending it', async () => {
  const { home, latest, finish, reject } = harness();
  await finish();
  home.setList({ text: 'x'.repeat(17000) });
  void home.poll();
  await reject('tooLarge');
  expect(home.error).toBe('tooLarge');
  expect(home.sessions).toBeUndefined();
  void home.poll();
  expect(latest().request).toEqual({ statusOnly: true });
  await finish();
  home.dispose();
});

it('keeps aggregate navigation and fresh publications available after invalidSearch without showing unfiltered rows', async () => {
  const { home, latest, finish } = harness();
  await finish();
  const text = 'word '.repeat(65);
  home.setList({ text });
  latest().reject(new StatisticsError('invalidSearch'));
  await vi.waitFor(() => expect(home.error).toBe('invalidSearch'));
  for (const page of [
    { kind: 'chart' },
    { kind: 'groups' },
    { kind: 'choices', dimension: 'model' },
  ] as const) {
    const pending = home.fetchPage(page, 128);
    expect(latest().request.list).toBeUndefined();
    await finish();
    await pending;
  }
  void home.poll();
  expect(latest().request).toEqual({ statusOnly: true });
  await finish(report({}, 'r2'));
  expect(latest().request.list).toBeUndefined();
  expect(latest().request.sessions?.limit).toBe(0);
  await finish(report({}, 'r2'));
  expect(home.report?.revision).toBe('r2');
  expect(home.sessions).toBeUndefined();
  expect(home.current.list.text).toBe(text);
  home.toggle({ undated: true });
  expect(latest().request.list).toBeUndefined();
  await finish(report({}, 'r2'));
  expect(home.error).toBe('invalidSearch');
  home.setList({ text: '' });
  await finish(report({}, 'r2'));
  expect(home.sessions).toBeDefined();
  expect(home.error).toBeUndefined();
  home.dispose();
});

it('restores a selected chart window from the session entry only within this visit', async () => {
  const visits = homeHistory();
  const original = history.state;
  const url = location.href;
  const fetcher = vi.fn(async () => Response.json(report()));
  vi.stubGlobal('fetch', fetcher);
  const write = (hash: string, data: unknown) => history.replaceState(data, '', hash);
  const first = visits.start(visits.fresh(), write);
  try {
    await vi.waitFor(() => expect(first.chart).toBeDefined());
    await first.fetchPage({ kind: 'chart' }, 128);
    first.current.chartPage = Infinity;
    first.toggle({ interval: '2026-06-02' });
    await vi.waitFor(() => expect(first.sessions).toBeDefined());
    const origin = visits.leave(first);
    write('#/session/browser-smoke', visits.state(origin));
    expect(JSON.stringify(history.state)).not.toContain('chartOffset');
    expect(JSON.stringify(history.state)).not.toContain('chartPage');
    expect(history.state.origin).not.toContain('128');
    expect(homeHistory().read()?.chartOffset ?? 0).toBe(0);
    const back = visits.start(visits.read()!, write);
    try {
      await vi.waitFor(() => expect(back.chart?.offset).toBe(128));
      expect(back.current.view.selection).toEqual({ interval: '2026-06-02' });
      expect(location.hash).not.toContain('128');
      // The history keeps the visit in memory, so Infinity is not turned into null.
      expect(back.current.chartPage).toBe(Infinity);
      back.setView({ metric: 'tokens' });
      expect(back.current.chartPage).toBe(Infinity);
      back.setView({ grain: 'week' });
      expect(back.current.chartPage).toBeUndefined();
      for (const patch of [
        { dates: { period: '7d' as const } },
        { filters: { project: 'p7k2' } },
      ]) {
        back.current.chartPage = 0;
        back.setView(patch);
        expect(back.current.chartPage).toBeUndefined();
      }
    } finally {
      back.dispose();
    }
  } finally {
    first.dispose();
    history.replaceState(original, '', url);
    vi.unstubAllGlobals();
  }
});

it('rejects mismatched aggregate revisions and pages for superseded views', async () => {
  const { home, latest, finish } = harness();
  await finish();
  const old = home.fetchPage({ kind: 'groups' }, 128);
  const delayed = latest();
  home.setView({ metric: 'tokens' });
  expect(delayed.signal.aborted).toBe(true);
  await finish();
  delayed.resolve(report());
  await old;
  expect(home.pages.groups).toBeUndefined();
  const current = home.fetchPage({ kind: 'groups' });
  await finish(report({}, 'wrong'));
  await current;
  expect(home.fresh('root')).toBe(false);
  expect(latest().request.revision).toBeUndefined();
  home.dispose();
});

it('gives separate stale actions their own recovery and reloads after a settled poll', async () => {
  const { home, latest, finish, calls } = harness();
  await finish();
  const first = home.fetchPage({ kind: 'chart' }, 128);
  latest().reject(new StatisticsError('staleRevision'));
  await first;
  await finish(tree('r2', 'l2', 'parent'));
  home.expand('parent');
  latest().reject(new StatisticsError('staleRevision'));
  await vi.waitFor(() => expect(latest().request.listRevision).toBeUndefined());
  expect(latest().request.revision).toBe('r2');
  await finish(tree('r2', 'l3', 'parent'));
  expect(latest().request.list?.parent).toBe('parent');
  // The child read alongside the rows fails quietly, so it is asked for again.
  latest().reject(new StatisticsError('staleRevision'));
  await vi.waitFor(() => expect(home.sessions).toBeDefined());
  await vi.waitFor(() => expect(home.busy).toBe(false));
  const count = calls.length;
  latest().reject(new StatisticsError('staleRevision'));
  await vi.waitFor(() => expect(home.error).toBe('staleRevision'));
  expect(calls).toHaveLength(count);
  void home.poll();
  await finish(report({}, 'r4'));
  expect(latest().request.statusOnly).toBeUndefined();
  await finish(report({}, 'r4'));
  expect(home.report?.revision).toBe('r4');
  expect(home.error).toBeUndefined();
  home.dispose();
});

it('publishes only accepted filter pages and keeps them across view and list changes', async () => {
  const { home, latest, finish } = harness();
  const old = latest();
  home.setView({ filters: { model: 'last' } });
  expect(latest().request).toMatchObject({ includeFilterOptions: true, options: { limit: 0 } });
  const model = { ...report().options, total: 129 };
  const selected = { name: 'Zebra', ref: 'last' };
  await finish({ ...report(), filterOptions: { model }, selectedOptions: { model: selected } });
  old.resolve({ ...report(), filterOptions: { model: report().options } });
  await Promise.resolve();
  expect(home.selectedChoice('model')).toEqual(selected);
  home.setView({ metric: 'tokens' });
  expect(latest().request.includeFilterOptions).toBeUndefined();
  await finish();
  home.setList({ sort: 'title' });
  expect(latest().request.includeFilterOptions).toBeUndefined();
  await finish();
  expect(home.pages['choices:model'].data?.options).toBe(model);
  expect(home.selectedChoice('model')).toEqual(selected);
  home.dispose();
});

it.each([undefined, 'staleRevision', 'unavailable'] as const)(
  'recovers a saved label after %s without losing other results',
  async (error) => {
    const { home, latest, finish, calls } = harness();
    home.setView({ filters: { project: 'p7k2' } });
    await finish({ ...report(), selectedOptions: { project: 128 } });
    const lookup = latest();
    const figures = home.report;
    home.setList({ sort: 'title' });
    const sort = latest();
    const count = calls.length;
    lookup.reject(error ? new StatisticsError(error) : new TypeError('offline'));
    await Promise.resolve();
    expect(home.report).toBe(figures);
    expect(home.error).toBeUndefined();
    expect(sort.signal.aborted).toBe(false);
    expect(calls).toHaveLength(count);
    await finish();
    void home.poll();
    await finish(error === 'staleRevision' ? { ...report(), listRevision: 'index' } : report());
    expect(latest().request).toMatchObject({
      choices: 'project',
      revision: 'r1',
      options: { offset: 128, limit: 1 },
    });
    expect(latest().request.listRevision).toBeUndefined();
    await finish();
    expect(home.current.projectLabel).toBe('Atlas');
    home.dispose();
  },
);

it('accepts a matching More page after a failed label request and ignores a late retry', async () => {
  const { home, latest, finish, reject, calls } = harness();
  home.setView({ filters: { project: 'p7k2' } });
  await finish({ ...report(), selectedOptions: { project: 129 } });
  await reject();
  void home.poll();
  await finish();
  const retry = latest();
  void home.fetchPage({ kind: 'choices', dimension: 'project' }, 128);
  await finish({
    ...report(),
    options: {
      total: 130,
      items: [
        { ref: 'other', name: 'Other' },
        { ref: 'p7k2', name: 'Atlas' },
      ],
    },
  });
  expect(home.current.projectLabel).toBe('Atlas');
  expect(retry.signal.aborted).toBe(true);
  retry.resolve({ ...report(), options: { total: 130, items: [{ ref: 'p7k2', name: 'Stale' }] } });
  await Promise.resolve();
  const count = calls.length;
  void home.poll();
  await finish();
  expect(calls).toHaveLength(count + 1);
  expect(home.current.projectLabel).toBe('Atlas');
  home.dispose();
});

it('reuses selected labels only for the same dimension, reference and catalogue generation', async () => {
  const { home, latest, finish, calls, reject } = harness();
  const choice = { ref: 'same', name: 'Z'.repeat(1025) };
  await finish();
  home.filter('model', choice);
  const count = calls.length;
  await finish({ ...report(), selectedOptions: { model: 128 } });
  void home.poll();
  await finish(report({}, 'r2'));
  await finish({ ...report({}, 'r2'), selectedOptions: { model: 129 } });
  expect(calls).toHaveLength(count + 2);
  expect(home.selectedChoice('model')).toEqual(choice);
  home.setView({ filters: { model: 'same', provider: 'same' } });
  await finish({ ...report({}, 'r2'), selectedOptions: { model: 129, provider: 128 } });
  expect(latest().request.choices).toBe('provider');
  await reject('unavailable');
  expect(home.report?.revision).toBe('r2');
  home.setView({ filters: { model: 'different' } });
  await finish({ ...report({}, 'r2'), selectedOptions: { model: 130 } });
  const old = latest();
  expect(old.request.options).toEqual({ offset: 130, limit: 1 });
  home.retry();
  await finish({
    ...report({}, 'r3'),
    catalogRevision: '2',
    selectedOptions: { model: { ref: 'different', name: 'New' } },
  });
  old.resolve({
    ...report({}, 'r2'),
    options: { items: [{ ref: 'different', name: 'Old' }], total: 131 },
  });
  await Promise.resolve();
  expect(home.selectedChoice('model')?.name).toBe('New');
  for (const [generation, catalogRevision] of [
    ['one', '3'],
    ['two', '3'],
  ]) {
    home.retry();
    const next = { ...report({}, 'r4'), generation, catalogRevision };
    await finish({ ...next, selectedOptions: { model: 128 } });
    expect(home.selectedChoice('model')).toBeUndefined();
    expect(latest().request.choices).toBe('model');
    await finish({
      ...next,
      options: { items: [{ ref: 'different', name: 'Latest' }], total: 129 },
    });
    expect(home.selectedChoice('model')?.name).toBe('Latest');
  }
  home.dispose();
});

it('restores nested expansion under new tokens, retains hidden parents and keeps child offsets on index changes', async () => {
  const initial = {
    ...visit(defaultHome('day')),
    revision: 'r0',
    listRevision: 'old',
    expanded: ['parent', 'nested', 'removed'],
    childOffsets: { 'children:parent': 50, 'children:nested': 50 },
  };
  const { home, latest, finish, calls } = harness(initial);
  await finish(tree('r1', 'index1', 'parent'));
  expect(calls).toHaveLength(2);
  expect(latest().request).toMatchObject({
    list: { parent: 'parent' },
    revision: 'r1',
    listRevision: 'index1',
    sessions: { offset: 50 },
  });
  await finish(tree('r1', 'index1', 'nested'));
  expect(latest().request.list?.parent).toBe('nested');
  await finish({ ...report(), listRevision: 'index1' });
  expect(home.current.expanded).toEqual(['parent', 'nested', 'removed']);
  void home.fetchPage({ kind: 'children', parent: 'parent' }, 50);
  await finish(tree('r1', 'index1', 'nested'));
  expect(home.current.childOffsets?.['children:parent']).toBe(50);
  void home.poll();
  await finish(tree('r1', 'index2', 'parent'));
  expect(latest().request.listRevision).toBe('index2');
  await finish(tree('r1', 'index2', 'parent'));
  expect(latest().request).toMatchObject({
    list: { parent: 'parent' },
    listRevision: 'index2',
    sessions: { offset: 50 },
  });
  await finish(tree('r1', 'index2', 'nested'));
  expect(latest().request.list?.parent).toBe('nested');
  const prefetch = latest();
  prefetch.reject(new StatisticsError('unknownReference'));
  await vi.waitFor(() => expect(latest()).not.toBe(prefetch));
  latest().reject(new StatisticsError('unknownReference'));
  await vi.waitFor(() => expect(home.pages['children:nested'].error).toBe('unknownReference'));
  expect(home.current.expanded).toEqual(['parent', 'nested', 'removed']);
  expect(home.sessions).toBeDefined();
  expect(home.pages['children:parent'].data).toBeDefined();
  home.dispose();
});

it('keeps expanded paths through partial nested reads and settled childless branches', async () => {
  const { home, finish, latest, calls } = harness();
  await finish(tree('r1', 'l1', 'parent'));
  home.expand('parent');
  await finish(tree('r1', 'l1', 'nested'));
  home.expand('nested');
  await finish(tree('r1', 'l1', 'leaf'));
  async function refresh(response: Report) {
    void home.poll();
    await finish(response);
    await finish(response);
  }
  const partial = tree('r2', 'l2', 'parent');
  partial.status = 'loading';
  partial.progress.checked = 0;
  await refresh(partial);
  // The old rows stay until their children have been read too.
  expect(home.report?.revision).toBe('r1');
  expect(latest().request.list?.parent).toBe('parent');
  const childless = tree('r2', 'l2', 'nested');
  childless.sessions.items[0].children = 0;
  await finish({ ...partial, sessions: childless.sessions });
  expect(home.current.expanded).toEqual(['parent', 'nested']);
  await vi.waitFor(() =>
    expect(home.pages['children:parent'].data?.sessions).toEqual(childless.sessions),
  );
  const scanning = tree('r3', 'l3');
  scanning.catalogComplete = false;
  await refresh(scanning);
  expect(home.current.expanded).toEqual(['parent', 'nested']);
  expect(home.sessions?.items).toEqual([]);
  expect(home.pages).toEqual({});
  await refresh(tree('r4', 'l4', 'parent'));
  await finish(tree('r4', 'l4', 'nested'));
  await finish(tree('r4', 'l4', 'leaf'));
  expect(home.current.expanded).toEqual(['parent', 'nested']);
  const settled = tree('r5', 'l5', 'parent');
  settled.sessions.items[0].children = 0;
  await refresh(settled);
  expect(home.current.expanded).toEqual(['parent', 'nested']);
  expect(
    calls
      .filter((c) => c.request.list?.parent)
      .map((c) => [c.request.revision, c.request.list?.parent]),
  ).toEqual([
    ['r1', 'parent'],
    ['r1', 'nested'],
    ['r2', 'parent'],
    ['r4', 'parent'],
    ['r4', 'nested'],
  ]);
  home.dispose();
});

it('retains a searched branch through index progress and a provisional missing reference', async () => {
  const initial = visit(defaultHome('day'));
  initial.list.text = 'query';
  initial.expanded = ['parent'];
  const { home, finish, latest, calls } = harness(initial);
  const incomplete = tree('r1', 'l1', 'parent');
  incomplete.index = { status: 'enabled', indexed: 1, total: 3, truncated: false };
  await finish(incomplete);
  latest().reject(new StatisticsError('unknownReference'));
  await vi.waitFor(() => expect(home.pages['children:parent'].error).toBe('unknownReference'));
  expect(home.current.expanded).toEqual(['parent']);
  const empty = tree('r1', 'l2');
  empty.index = { ...incomplete.index, indexed: 2 };
  void home.poll();
  await finish(empty);
  await finish(empty);
  expect(home.sessions?.items).toEqual([]);
  expect(home.current.expanded).toEqual(['parent']);
  const complete = tree('r1', 'l3', 'parent');
  complete.index = { ...incomplete.index, indexed: 3 };
  void home.poll();
  await finish(complete);
  await finish(complete);
  expect(latest().request).toMatchObject({
    listRevision: 'l3',
    list: { text: 'query', parent: 'parent' },
  });
  await finish(tree('r1', 'l3', 'child'));
  expect(home.current.expanded).toEqual(['parent']);
  expect(calls.filter((c) => c.request.list?.parent)).toHaveLength(2);
  home.dispose();
});

it('does not wait for unrelated index work without a search', async () => {
  const initial = visit(defaultHome('day'));
  initial.expanded = ['gone'];
  const { home, finish } = harness(initial);
  await finish({ ...tree(), index: { status: 'enabled', indexed: 1, total: 2, truncated: false } });
  expect(home.current.expanded).toEqual(['gone']);
  expect(home.listSettled).toBe(true);
  home.dispose();
});

it('allows scroll restoration but retains hidden expansion without repeated lookups for capped searches', async () => {
  const initial = visit(defaultHome('day'));
  initial.list.text = 'query';
  initial.expanded = ['hidden'];
  const { home, finish, calls } = harness(initial);
  const capped = tree();
  capped.index = { status: 'enabled', indexed: 300, total: 300, truncated: true };
  await finish(capped);
  expect(home.listSettled).toBe(true);
  for (let i = 0; i < 2; i++) {
    const poll = home.poll();
    await finish(capped);
    await poll;
  }
  expect(home.current.expanded).toEqual(['hidden']);
  expect(calls.filter((c) => !c.request.statusOnly)).toHaveLength(1);
  home.dispose();
});

it.each(['sort', 'expand', 'select'])(
  'keeps chart and choices on index-only conflict during %s',
  async (action) => {
    const { home, latest, finish } = harness();
    await finish(tree('r1', 'r1-all', 'parent'));
    void home.fetchPage({ kind: 'chart' }, 128);
    await finish();
    const chart = home.chart;
    void home.fetchPage({ kind: 'choices', dimension: 'model' });
    await finish();
    if (action === 'sort') home.setList({ sort: 'cost' });
    else if (action === 'expand') home.expand('parent');
    else home.toggle({ undated: true });
    latest().reject(new StatisticsError('staleRevision'));
    await vi.waitFor(() => expect(latest().request.listRevision).toBeUndefined());
    const retry = latest();
    expect(retry.request.revision).toBe('r1');
    expect(home.chart).toBe(chart);
    expect(home.pages['choices:model'].data).toBeDefined();
    void home.fetchPage({ kind: 'choices', dimension: 'agent' });
    expect(latest().request.choices).toBe('agent');
    await finish();
    retry.resolve(tree('r1', 'new', 'parent'));
    if (action === 'expand')
      await vi.waitFor(() => expect(latest().request.list?.parent).toBe('parent'));
    await vi.waitFor(() => expect(home.sessions).toBeDefined());
    if (action === 'expand') expect(latest().request.listRevision).toBe('new');
    expect(home.chart).toBe(chart);
    home.dispose();
  },
);
it('retains nested expansion when a sibling opens while the parent is collapsed', async () => {
  const { home, finish, latest } = harness();
  await finish(tree('r1', 'l', 'parent', 'other'));
  home.expand('parent');
  await finish(tree('r1', 'l', 'nested'));
  home.expand('nested');
  await finish(tree('r1', 'l'));
  home.expand('parent');
  home.expand('other');
  await finish(tree('r1', 'l'));
  home.expand('parent');
  expect(latest().request.list?.parent).toBe('parent');
  await finish(tree('r1', 'l', 'nested'));
  expect(home.current.expanded).toContain('nested');
  expect(home.pages['children:nested'].data).toBeDefined();
  home.dispose();
});
function longReport(offset: number) {
  const response = report();
  const date = (i: number) => new Date(Date.UTC(2026, 0, 25 + i)).toISOString().slice(0, 10);
  response.range = { start: date(0), end: date(256) };
  response.chart.total = 257;
  response.chart.items = Array.from({ length: Math.min(128, 257 - offset) }, (_, i) => {
    const day = date(i + offset);
    return { ...response.chart.items[0], interval: { start: day, end: day } };
  });
  return response;
}

it('keeps a later chart window mounted on selection and clear, restores it privately and resets on incompatible changes', async () => {
  const { home, latest, finish } = harness(
    visit({ ...defaultHome('day'), dates: { period: 'all' } }),
  );
  await finish(longReport(0));
  void home.fetchPage({ kind: 'chart' }, 128);
  await finish(longReport(128));
  const chart = home.chart;
  expect(chart?.offset).toBe(128);
  const selection = { interval: '2026-06-02' };
  expect(chart?.items[0].interval.start).toBe(selection.interval);
  for (const interval of [selection.interval, undefined]) {
    void home.fetchPage({ kind: 'groups' }, 128);
    await finish();
    expect(home.pages.groups.data?.groups).toBeDefined();
    expect(home.sessions).toBeDefined();
    home.toggle(selection);
    expect(home.chart).toBe(chart);
    expect(home.fresh('groups')).toBe(false);
    expect(latest().request.chart?.limit).toBe(0);
    expect(latest().request.interval).toBe(interval);
    await finish();
    expect(home.chart).toBe(chart);
  }
  home.toggle(selection);
  const selected = latest();
  const paging = home.fetchPage({ kind: 'chart' }, 256);
  expect(latest().request.interval).toBeUndefined();
  await finish(longReport(256));
  await paging;
  selected.resolve(longReport(0));
  await vi.waitFor(() => expect(home.sessions).toBeDefined());
  expect(home.chart?.offset).toBe(256);
  const saved = home.current;
  home.dispose();
  expect(homeHash(saved.view)).not.toContain('256');
  const back = harness(saved);
  expect(back.latest().request.chart?.offset).toBe(256);
  await back.finish(longReport(256));
  expect(back.home.chart?.offset).toBe(256);
  back.home.page(100);
  await back.finish(longReport(256));
  void back.home.poll();
  await back.finish(report({}, 'r2'));
  expect(back.latest().request.sessions?.offset).toBe(100);
  expect(back.latest().request.chart?.offset).toBe(256);
  expect(back.home.fresh('chart')).toBe(false);
  await back.finish(report({}, 'r2'));
  void back.home.fetchPage({ kind: 'chart' }, 128);
  await back.finish(report({}, 'r2'));
  back.home.setView({ dates: { period: '30d' } });
  expect(back.latest().request.chart?.offset).toBe(0);
  expect(back.home.fresh('chart')).toBe(false);
  back.home.dispose();
});

it.each(['model', 'provider'] as const)(
  'preserves the %s filter instead of enabling incompatible catalogue mode',
  (dimension) => {
    const { home, latest } = harness();
    home.setList({ catalogue: true });
    expect(latest().request.list?.catalogue).toBe(true);
    home.filter(dimension, { ref: 'id', name: 'name' });
    expect(latest().request.list?.catalogue).toBeUndefined();
    home.setList({ catalogue: true });
    expect(home.current.list.catalogue).toBeUndefined();
    expect(latest().request[dimension]).toBe('id');
    expect(latest().request.list?.catalogue).toBeUndefined();
    home.dispose();
  },
);
it('keeps chart, figures and grouping independent of list inputs, and rejects late list results', async () => {
  const { home, finish, latest } = harness();
  await finish();
  const full = home.report;
  home.setList({ text: 'private' });
  const old = latest();
  expect(old.request).toMatchObject({
    revision: 'r1',
    list: { text: 'private' },
    chart: { limit: 0 },
    groups: { limit: 0 },
  });
  expect(old.request.listRevision).toBeUndefined();
  home.setList({ text: 'new' });
  expect(old.signal.aborted).toBe(true);
  await finish();
  const current = home.sessions;
  old.resolve(report(old.request, 'late'));
  await Promise.resolve();
  expect(home.sessions).toBe(current);
  expect(home.report).toBe(full);
  home.setList({ sort: 'cost', changedToday: true, over: 0 });
  expect(latest().request.listRevision).toBe('r1-filtered');
  await finish();
  home.page(50);
  expect(latest().request.sessions).toEqual({ offset: 50, limit: 50 });
  await finish();
  home.setList({ since: '2026-06-01T00:00:00Z', unknownCost: true });
  expect(home.current.list.changedToday).toBeUndefined();
  expect(home.current.list.over).toBeUndefined();
  expect(home.report).toBe(full);
  home.dispose();
});
it('keeps interval through grouping and metric changes, not dates or grain; filters by opaque No project', async () => {
  const { home, latest, save } = harness();
  const first = latest();
  home.toggle({ interval: '2026-06-02' });
  home.setView({ group: 'model', metric: 'perPrompt' });
  home.filter('project', { name: null, ref: 'p7k2' });
  expect(latest().request).toMatchObject({
    project: 'p7k2',
    interval: '2026-06-02',
    group: 'model',
    metric: 'perPrompt',
  });
  expect(home.current.projectLabel).toBe('No project');
  home.setView({ dates: { period: 'all' } });
  expect(home.current.view.selection).toEqual({});
  home.toggle({ undated: true });
  home.toggle({ undated: true });
  expect(home.current.view.selection).toEqual({});
  home.toggle({ undated: true });
  home.setView({ grain: 'week' });
  expect(home.current.view.selection).toEqual({});
  expect(save).toHaveBeenCalledExactlyOnceWith('week');
  first.resolve(report());
  await Promise.resolve();
  expect(home.report).toBeUndefined();
  home.dispose();
});
it('ties only models and children to both revisions, suppressing older choices and disposed responses', async () => {
  const { home, latest, finish } = harness();
  await finish();
  home.expand('root');
  const child = latest();
  expect(child.request).toMatchObject({
    list: { tree: true, parent: 'root' },
    revision: 'r1',
    listRevision: 'r1-all',
  });
  void home.fetchPage({ kind: 'models', id: 'one', tree: false }, 128);
  expect(latest().request.list).toMatchObject({
    modelSession: 'one',
    tree: false,
    models: { offset: 128, limit: 128 },
  });
  expect(latest().request.list?.parent).toBeUndefined();
  expect(latest().request.listRevision).toBe('r1-all');
  await finish();
  void home.fetchPage({ kind: 'choices', dimension: 'model' });
  const old = latest();
  void home.fetchPage({ kind: 'choices', dimension: 'model' }, 128);
  expect(old.signal.aborted).toBe(true);
  expect(latest().request).toMatchObject({
    choices: 'model',
    options: { offset: 128, limit: 128 },
    revision: 'r1',
  });
  expect(latest().request).not.toHaveProperty('listRevision');
  expect(latest().request).not.toHaveProperty('list');
  await finish();
  old.resolve(report());
  await Promise.resolve();
  expect(home.pages['choices:model'].offset).toBe(128);
  home.setList({ sort: 'size' });
  expect(child.signal.aborted).toBe(true);
  expect(home.pages['models:false:one']).toBeUndefined();
  child.resolve(report());
  await Promise.resolve();
  expect(home.pages['children:root']).toBeUndefined();
  const root = latest();
  home.dispose();
  await finish();
  expect(root.signal.aborted).toBe(true);
  expect(home.sessions).toBeUndefined();
});
it('polls without tokens, refreshes only rows for index changes and invalidates late pages across generations', async () => {
  vi.useFakeTimers();
  const { home, latest, finish, calls } = harness();
  await finish();
  home.setList({ text: 'private' });
  await finish();
  const base = home.report;
  await vi.advanceTimersByTimeAsync(5000);
  expect(latest().request).toEqual({ statusOnly: true, list: { text: 'private' } });
  await finish({ ...report(), listRevision: 'new index' });
  expect(latest().request.chart?.limit).toBe(0);
  expect(latest().request.listRevision).toBe('new index');
  await finish({ ...report(), listRevision: 'new index' });
  expect(home.report).toBe(base);
  void home.fetchPage({ kind: 'groups' }, 128);
  const late = latest();
  void home.poll();
  await finish({ ...report({}, 'r2'), generation: 'two', zone: 'new' });
  expect(home.fresh('root')).toBe(false);
  expect(late.signal.aborted).toBe(true);
  expect(latest().request.revision).toBeUndefined();
  await finish({ ...report({}, 'r2'), generation: 'two', zone: 'new' });
  late.resolve(report());
  await Promise.resolve();
  expect(home.pages.groups).toBeUndefined();
  expect(home.report?.generation).toBe('two');
  home.dispose();
  const count = calls.length;
  await vi.advanceTimersByTimeAsync(10000);
  expect(calls).toHaveLength(count);
});
it('does not publish a slow initial report after a poll sees a new generation', async () => {
  const { home, latest, finish } = harness();
  const slow = latest();
  const poll = home.poll();
  await finish({ ...report({}, 'fresh'), generation: 'new' });
  await poll;
  slow.resolve(report());
  await vi.waitFor(() => expect(slow.signal.aborted).toBe(true));
  expect(home.report).toBeUndefined();
  await finish({ ...report({}, 'fresh'), generation: 'new' });
  expect(home.report?.revision).toBe('fresh');
  home.dispose();
});

it('retries a stale page once without tokens, not indefinitely, and can recover manually', async () => {
  const { home, calls, finish, latest } = harness();
  await finish();
  home.page(50);
  latest().reject(new StatisticsError('staleRevision'));
  await vi.waitFor(() => expect(latest().request.listRevision).toBeUndefined());
  expect(latest().request.sessions?.offset).toBe(50);
  expect(latest().request.revision).toBe('r1');
  expect(latest().request.listRevision).toBeUndefined();
  latest().reject(new StatisticsError('staleRevision'));
  await vi.waitFor(() => expect(latest().request.revision).toBeUndefined());
  latest().reject(new StatisticsError('staleRevision'));
  await vi.waitFor(() => expect(home.busy).toBe(false));
  expect(calls).toHaveLength(4);
  expect(home.error).toBe('staleRevision');
  expect(home.report?.revision).toBe('r1');
  expect(home.sessions).toBeUndefined();
  home.retry();
  await finish();
  expect(home.report).toBeDefined();
  home.dispose();
});
it('does not keep the previous grouping when Retry interrupts a view change', async () => {
  const { home, finish, reject } = harness();
  await finish();
  home.setView({ group: 'provider' });
  void home.poll();
  await reject();
  home.retry();
  await reject();
  expect(home.report).toBeUndefined();
  expect(home.chart).toBeUndefined();
  home.dispose();
});

it('keeps matching figures when a page change fails and retries just the rows', async () => {
  const { home, finish, reject, latest } = harness();
  await finish();
  const { report: figures, chart } = home;
  void home.fetchPage({ kind: 'groups' }, 125);
  const groups = latest();
  home.page(50);
  await reject();
  expect(groups.signal.aborted).toBe(false);
  expect(home.pages.groups).toEqual({ offset: 125 });
  expect(home.report).toBe(figures);
  expect(home.chart).toBe(chart);
  expect(home.sessions).toBeUndefined();
  void home.poll();
  await finish();
  expect(latest().request.sessions?.offset).toBe(50);
  await finish();
  expect(home.sessionsOffset).toBe(50);
  home.dispose();
});

it('keeps figures during a slow reload after a stale child', async () => {
  vi.useFakeTimers();
  const { home, finish, reject } = harness();
  await finish(tree('r1', 'l1', 'parent'));
  home.expand('parent');
  await reject('staleRevision');
  await reject('staleRevision');
  await vi.advanceTimersByTimeAsync(600);
  expect(home.report?.revision).toBe('r1');
  await reject();
  expect(home.offline).toBe(true);
  home.dispose();
});

it('keeps the last publication when the server changes twice during refresh', async () => {
  const { home, finish, reject } = harness();
  await finish();
  void home.poll();
  await finish(report({}, 'r2'));
  await reject('staleRevision');
  await reject('staleRevision');
  expect(home.report?.revision).toBe('r1');
  expect(home.sessions).toBeDefined();
  void home.poll();
  await finish(report({}, 'r4'));
  await finish(report({}, 'r4'));
  expect(home.report?.revision).toBe('r4');
  home.dispose();
});

it('retries disconnected child lists but not rejected ones on recovery', async () => {
  const { home, finish, reject, latest, calls } = harness();
  const root = tree('r1', 'l1', 'a', 'b');
  await finish(root);
  home.expand('a');
  await reject();
  home.expand('b');
  await reject('unknownReference');
  const count = calls.length;
  void home.poll();
  await finish(root);
  expect(calls).toHaveLength(count + 2);
  expect(latest().request.list?.parent).toBe('a');
  home.dispose();
});

it('ignores the current view controls while offline', async () => {
  const { home, finish, reject, calls } = harness();
  await finish();
  void home.poll();
  await reject();
  const { metric, dates, grain } = home.current.view;
  home.setView({ metric });
  home.setView({ dates: { ...dates } });
  home.setView({ grain });
  expect(calls).toHaveLength(2);
  expect(home.offline).toBe(true);
  home.dispose();
});

it('does not repeat a rejected list request on the next check', async () => {
  const { home, finish, reject, latest } = harness();
  await finish();
  home.page(50);
  await reject('invalidRequest');
  void home.poll();
  await finish();
  expect(latest().request.statusOnly).toBe(true);
  expect(home.error).toBe('invalidRequest');
  home.dispose();
});

it('retries a disconnected clear even when the last catalogue response was blocked', async () => {
  const initial = visit(defaultHome('day'));
  initial.list.over = 0;
  const { home, latest, finish, reject } = harness(initial);
  await finish(catalogueResponse(latest().request));
  expect(home.blocked).toEqual(['cost']);
  home.clearUnsupported();
  await reject();
  void home.poll();
  await finish(catalogueResponse(latest().request));
  expect(latest().request.sessions?.limit).toBe(50);
  await finish(catalogueResponse(latest().request));
  expect(home.sessions?.matches).toBe(1);
  home.dispose();
});

it.each([false, true])(
  'compares an overtaking status poll with the calculation snapshot (changed: %s)',
  async (changed) => {
    const { home, calls, finish, latest } = harness();
    const root = latest();
    const status = {
      ...catalogueResponse({ statusOnly: true }, 'r1'),
      status: 'complete' as const,
    };
    void home.poll();
    await finish(changed ? { ...status, revision: 'r2' } : status);
    const fallback = {
      ...catalogueResponse({}),
      status: 'complete' as const,
      catalogueOnly: 'calculation' as const,
      revision: 'r1:catalogue',
      listRevision: 'r1-all:catalogue',
      pollRevision: status.revision,
      pollListRevision: status.listRevision,
    };
    root.resolve(fallback);
    await vi.waitFor(() => expect(!home.busy || calls.length > 2).toBe(true));
    expect(calls).toHaveLength(changed ? 3 : 2);
    if (changed) {
      expect(home.sessions).toBeUndefined();
      await finish(report({}, 'r2'));
      expect(home.report?.revision).toBe('r2');
    } else {
      expect(home.sessions?.matches).toBe(1);
      home.page(50);
      expect(latest().request).toMatchObject({
        revision: 'r1:catalogue',
        listRevision: 'r1-all:catalogue',
      });
    }
    home.dispose();
  },
);

it('checks a failed calculation with a full request and keeps its interval for choices', async () => {
  const initial = visit(defaultHome('day'));
  initial.view.selection = { interval: '2026-06-02' };
  const { home, latest, finish } = harness(initial);
  const fallback = {
    ...catalogueResponse({}),
    status: 'complete' as const,
    catalogueOnly: 'calculation' as const,
    pollRevision: 'off',
    pollListRevision: 'off-all',
    revision: 'off:catalogue',
    listRevision: 'off-all:catalogue',
  };
  await finish(fallback);
  void home.fetchPage({ kind: 'choices', dimension: 'agent' });
  expect(latest().request.interval).toBe('2026-06-02');
  await finish(fallback);
  void home.poll();
  await finish({ ...catalogueResponse({ statusOnly: true }), status: 'complete' });
  expect(latest().request.interval).toBe('2026-06-02');
  expect(home.report).toBeUndefined();
  await finish(report(latest().request, 'recovered'));
  expect(home.catalogue).toBeUndefined();
  expect(home.chart).toBeDefined();
  home.dispose();
});

it('removes the connection warning when the previous report disappears', async () => {
  vi.useFakeTimers();
  const { home, finish, reject } = harness();
  await finish();
  home.setView({ dates: { period: '7d' } });
  void home.poll();
  await reject();
  expect(home.offline).toBe(true);
  await vi.advanceTimersByTimeAsync(500);
  expect(home.report).toBeUndefined();
  expect(home.offline).toBe(false);
  home.dispose();
});

it('keeps the connection warning until the new publication succeeds or another error replaces it', async () => {
  const { home, finish, reject } = harness();
  await finish();
  void home.poll();
  await reject();
  void home.poll();
  await finish(report({}, 'r2'));
  expect(home.offline).toBe(true);
  await reject();
  expect(home.offline).toBe(true);
  void home.poll();
  await finish(report({}, 'r2'));
  await reject('unknownReference');
  expect(home.error).toBe('unknownReference');
  expect(home.offline).toBe(false);
  home.dispose();
});

it('replaces the connection warning when the server rejects the search', async () => {
  const { home, finish, reject } = harness();
  await finish();
  void home.poll();
  await reject();
  home.setList({ text: 'word '.repeat(65) });
  await reject('invalidSearch');
  expect(home.error).toBe('invalidSearch');
  expect(home.offline).toBe(false);
  home.dispose();
});

it('restarts interrupted page requests after a failed Retry', async () => {
  const { home, finish, reject, latest } = harness();
  await finish(tree('r1', 'l1', 'parent'));
  home.expand('parent');
  void home.fetchPage({ kind: 'groups' }, 125);
  void home.poll();
  await reject();
  home.retry();
  await reject();
  expect(home.pages).toEqual({});
  void home.poll();
  await finish(tree('r1', 'l1', 'parent'));
  expect(latest().request.list?.parent).toBe('parent');
  home.dispose();
});

it('keeps the report after a failed connection until polling recovers', async () => {
  const { home, latest, finish } = harness();
  await finish();
  const poll = home.poll();
  latest().reject(new TypeError('Failed to fetch'));
  await poll;
  expect(home.report).toBeDefined();
  expect(home.chart).toBeDefined();
  expect(home.sessions).toBeDefined();
  expect(home.offline).toBe(true);
  void home.poll();
  await finish();
  expect(home.offline).toBe(false);
  home.dispose();
});

it('keeps a slow replacement together after a connection failure and retries it', async () => {
  vi.useFakeTimers();
  const { home, latest, finish } = harness();
  await finish();
  void home.poll();
  await finish(report({}, 'r2'));
  await vi.advanceTimersByTimeAsync(600);
  latest().reject(new TypeError('Failed to fetch'));
  await vi.advanceTimersByTimeAsync(0);
  expect(home.offline).toBe(true);
  expect(home.report?.revision).toBe('r1');
  expect(home.chart?.revision).toBe('r1');
  expect(home.sessions).toBeDefined();
  home.retry();
  await finish(report({}, 'r2'));
  expect(home.offline).toBe(false);
  expect(home.report?.revision).toBe('r2');
  home.dispose();
});

it('retains unresolved references while loading, and clears reports on unavailable, disabled and pending status', async () => {
  const { home, latest, finish } = harness();
  home.filter('model', { name: 'A', ref: 'm2' });
  latest().reject(new StatisticsError('pendingReference'));
  await vi.waitFor(() => expect(home.error).toBe('pendingReference'));
  void home.poll();
  await finish(report({}, 'r2'));
  expect(latest().request.model).toBe('m2');
  await finish(report({}, 'r2'));
  const poll = home.poll();
  latest().reject(new StatisticsError('unavailable'));
  await poll;
  expect(home.report).toBeUndefined();
  expect(home.error).toBe('unavailable');
  for (const status of ['pending', 'disabled'] as const) {
    const { sessions, ...common } = report({}, status);
    void home.poll();
    await finish({ ...common, status });
    await finish({ ...common, status });
    expect(home.status?.status).toBe(status);
    expect(home.sessions).toBeUndefined();
    expect(home.current.view.filters.model).toBe('m2');
  }
  home.dispose();
});

it('checks each second for a first publication, ten times at most', async () => {
  vi.useFakeTimers();
  const { home, calls, finish } = harness();
  const { sessions, ...common } = report();
  const pending = { ...common, status: 'pending' as const };
  await finish(pending);
  const at: number[] = [];
  let answered = calls.length;
  for (let tenth = 1; tenth <= 300; tenth++) {
    await vi.advanceTimersByTimeAsync(100);
    for (; answered < calls.length; answered++) {
      at.push(tenth / 10);
      calls[answered].resolve(pending);
    }
    await Promise.resolve();
  }
  // Ten quick checks, one at a time, beside the usual poll every five seconds.
  const expected = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 5, 10, 15, 20, 25, 30];
  expect(at).toEqual(expected.sort((a, b) => a - b));
  home.dispose();
});

it('loads a first publication as soon as a check finds it', async () => {
  vi.useFakeTimers();
  const { home, latest, finish } = harness();
  const { sessions, ...common } = report();
  await finish({ ...common, status: 'pending' });
  await vi.advanceTimersByTimeAsync(1000);
  expect(latest().request.statusOnly).toBe(true);
  await finish(common);
  // The check reloads through a poll, which then asks for everything.
  await finish(common);
  expect(latest().request.statusOnly).toBeUndefined();
  await finish();
  expect(home.sessions).toBeDefined();
  home.dispose();
});

it('loads at once when a check finds sessions still to be read', async () => {
  vi.useFakeTimers();
  const { home, calls, latest, finish } = harness();
  const { sessions, ...common } = report();
  await finish({ ...common, status: 'pending' });
  await vi.advanceTimersByTimeAsync(1000);
  const loading: Status = {
    ...common,
    status: 'loading',
    progress: { ...common.progress, checked: 0, total: 100 },
  };
  await finish(loading);
  // Before the five-second poll: the check polls, and that poll asks for everything.
  await finish(loading);
  expect(latest().request.statusOnly).toBeUndefined();
  expect(calls).toHaveLength(4);
  home.dispose();
});

it('changes only the chart and breakdown for a new metric, keeping the list as it was', async () => {
  vi.useFakeTimers();
  const { home, latest, finish } = harness();
  await finish(tree('r1', 'r1-all', 'parent'));
  home.page(50);
  await finish(tree('r1', 'r1-all', 'parent'));
  home.expand('parent');
  await finish(tree('r1', 'r1-all', 'child'));
  const { sessions } = home;
  const children = home.pages['children:parent'];
  home.setView({ metric: 'tokens' });
  expect(latest().request).toMatchObject({
    revision: 'r1',
    listRevision: 'r1-all',
    sessions: { offset: 50 },
  });
  await vi.advanceTimersByTimeAsync(10000);
  expect(home.sessions).toBe(sessions);
  expect(home.report).toBeDefined();
  expect(home.current).toMatchObject({ offset: 50, expanded: ['parent'] });
  await finish(tree('r1', 'r1-all', 'parent'));
  expect(home.pages['children:parent']).toBe(children);
  home.dispose();
});

it('clears figures immediately on a new generation', async () => {
  const { home, finish } = harness();
  await finish();
  home.invalidate();
  expect(home.report).toBeUndefined();
  expect(home.chart).toBeUndefined();
  expect(home.sessions).toBeUndefined();
  home.dispose();
});

it.each(['selection', 'date range'])(
  'drops outdated values only when a %s is slow or fails',
  async (change) => {
    vi.useFakeTimers();
    const { home, latest, finish } = harness();
    await finish();
    const { report: figures, sessions } = home;
    const start = () =>
      change === 'selection'
        ? home.toggle({ interval: '2026-06-02' })
        : home.setView({
            dates: { period: home.current.view.dates.period === '7d' ? '30d' : '7d' },
          });
    start();
    await vi.advanceTimersByTimeAsync(400);
    // Another request does not give the old values any longer.
    start();
    expect(home.report).toBe(figures);
    expect(home.sessions).toBe(sessions);
    await vi.advanceTimersByTimeAsync(100);
    expect(home.report).toBeUndefined();
    expect(home.sessions).toBeUndefined();
    await finish();
    start();
    latest().reject(new StatisticsError('invalidRange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(home.report).toBeUndefined();
    expect(home.sessions).toBeUndefined();
    home.dispose();
  },
);

/** Resolves a request as the server would, then lets what follows from it run. */
async function answer(call: ReturnType<ReturnType<typeof harness>['latest']>, value: Report) {
  call.resolve(value);
  await vi.advanceTimersByTimeAsync(0);
}

it.each(['search', 'selection'])(
  'gives figures that outlive a slow %s 500 ms once another change outdates them',
  async (first) => {
    vi.useFakeTimers();
    const { home, finish } = harness();
    await finish();
    if (first === 'search') home.setList({ text: 'typed' });
    else home.toggle({ interval: '2026-06-02' });
    await vi.advanceTimersByTimeAsync(700);
    home.setView({ dates: { period: '7d' } });
    await vi.advanceTimersByTimeAsync(499);
    await vi.advanceTimersByTimeAsync(1);
    expect(home.report).toBeUndefined();
    expect(home.chart).toBeUndefined();
    home.dispose();
  },
);

it('does not give rows held by a slow index refresh more time for a later change', async () => {
  vi.useFakeTimers();
  const { home, finish } = harness();
  await finish();
  void home.poll();
  await finish({ ...report(), listRevision: 'indexed' });
  await vi.advanceTimersByTimeAsync(400);
  expect(home.sessions).toBeDefined();
  home.setView({ dates: { period: '7d' } });
  await vi.advanceTimersByTimeAsync(100);
  expect(home.sessions).toBeUndefined();
  home.dispose();
});

const titles = (rows?: Report['sessions']) => rows?.items.map((item) => item.metadata.title);

it('ignores a child page from the index before the one a new metric found', async () => {
  vi.useFakeTimers();
  const { home, latest, finish } = harness();
  await finish(tree('r1', 'l1', 'parent'));
  home.expand('parent');
  await finish(tree('r1', 'l1', 'before'));
  void home.fetchPage({ kind: 'children', parent: 'parent' }, 50);
  const older = latest();
  home.setView({ metric: 'tokens' });
  latest().reject(new StatisticsError('staleRevision'));
  await vi.advanceTimersByTimeAsync(0);
  await answer(latest(), tree('r1', 'l2', 'parent'));
  await answer(latest(), tree('r1', 'l2', 'after'));
  await answer(older, tree('r1', 'l1', 'before'));
  expect(titles(home.pages['children:parent'].data?.sessions)).toEqual(['after']);
  home.dispose();
});

it.each([0, 600])(
  'drops old children when a metric overtakes an index refresh after %i ms',
  async (delay) => {
    vi.useFakeTimers();
    const { home, latest, finish } = harness();
    await finish(tree('r1', 'l1', 'parent'));
    home.expand('parent');
    await finish(tree('r1', 'l1', 'before'));
    void home.poll();
    await finish(tree('r1', 'l2', 'parent'));
    await vi.advanceTimersByTimeAsync(delay);
    home.setView({ metric: 'tokens' });
    // Too slow for the children to be read before the rows are published.
    await vi.advanceTimersByTimeAsync(600);
    await answer(latest(), tree('r1', 'l2', 'parent'));
    expect(home.pages['children:parent'].data).toBeUndefined();
    await answer(latest(), tree('r1', 'l2', 'after'));
    expect(titles(home.pages['children:parent'].data?.sessions)).toEqual(['after']);
    home.dispose();
  },
);

it('reloads everything when a new metric follows an unfinished selection', async () => {
  const { home, latest, finish } = harness();
  await finish();
  home.toggle({ interval: '2026-06-02' });
  home.setView({ metric: 'tokens' });
  expect(latest().request).toMatchObject({ interval: '2026-06-02', chart: { limit: 128 } });
  expect(latest().request.revision).toBeUndefined();
  home.dispose();
});

it('stops reading children once the rows are published without them', async () => {
  vi.useFakeTimers();
  const { home, latest, finish, calls } = harness();
  await finish(tree('r1', 'l1', 'a', 'b'));
  home.expand('a');
  await finish(tree('r1', 'l1'));
  home.expand('b');
  await finish(tree('r1', 'l1'));
  void home.poll();
  await answer(latest(), tree('r2', 'l2'));
  await answer(latest(), tree('r2', 'l2', 'a', 'b'));
  const slow = latest();
  expect(slow.request.list?.parent).toBe('a');
  await vi.advanceTimersByTimeAsync(500);
  const count = calls.length;
  await answer(slow, tree('r2', 'l2'));
  expect(calls).toHaveLength(count);
  home.dispose();
});

/** A small seeded generator, so that a failing sequence can be run again. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
}

it('keeps to the 500 ms rule and one list revision through overlapping changes', async () => {
  for (let seed = 1; seed <= 40; seed++) {
    vi.useFakeTimers();
    const pick = random(seed * 7919);
    const { home, calls } = harness();
    let revision = 1;
    let index = 1;
    const answered = new Set<(typeof calls)[number]>();
    const code = () => {
      const { dates, selection } = home.current.view;
      return (dates.period === '7d' ? 7 : 90) + (selection.interval ? 1000 : 0);
    };
    function respond(call: (typeof calls)[number]) {
      answered.add(call);
      const q = call.request;
      const listRevision = `${revision}.${index}.${q.list?.text ?? ''}`;
      if (
        (q.revision && q.revision !== `r${revision}`) ||
        (q.listRevision && q.listRevision !== listRevision)
      )
        return call.reject(new StatisticsError('staleRevision'));
      const tag = (q.period === '7d' ? 7 : 90) + (q.interval ? 1000 : 0);
      const response = tree(`r${revision}`, listRevision, q.list?.parent ? 'child' : 'parent');
      response.figures = { ...response.figures, active: tag };
      response.sessions.items[0].metadata.title = listRevision;
      if (q.statusOnly) {
        const { sessions, chart, options, groups, figures, undated, ...status } = response;
        return call.resolve(status as Status);
      }
      call.resolve(response);
    }
    const changes = [
      () => home.setView({ metric: pick(2) ? 'tokens' : 'cost' }),
      () => home.setView({ group: pick(2) ? 'model' : 'project' }),
      () => home.setView({ dates: { period: pick(2) ? '7d' : '90d' } }),
      () => home.toggle({ interval: '2026-06-02' }),
      () => home.setList({ text: pick(2) ? 'typed' : '' }),
      () => home.page(pick(2) * 50),
      () => home.expand('parent'),
      () => void home.fetchPage({ kind: 'children', parent: 'parent' }, pick(2) * 50),
      () => void home.poll(),
      () => void index++,
      () => void revision++,
    ];
    let outdated: number | undefined;
    const steps: string[] = [];
    for (let step = 0; step < 40; step++) {
      const waiting = calls.filter((call) => !answered.has(call) && !call.signal.aborted);
      const kind = pick(3);
      if (kind === 0) {
        const change = pick(changes.length);
        steps.push(`change ${change}`);
        changes[change]();
      } else if (kind === 1 && waiting.length) {
        const i = pick(waiting.length);
        steps.push(`answer ${i}`);
        respond(waiting[i]);
      }
      const wait = kind === 2 ? [100, 400, 500][pick(3)] : 0;
      if (wait) steps.push(`wait ${wait}`);
      // Checked a millisecond at the end too, when a timer due at exactly 500 ms has run.
      await vi.advanceTimersByTimeAsync(wait);
      if (home.report && home.report.figures.active !== code()) {
        outdated ??= Date.now();
        expect(Date.now() - outdated, `seed ${seed}: ${steps.join(', ')}`).toBeLessThan(500);
      } else outdated = undefined;
    }
    for (let round = 0; round < 40; round++) {
      for (const call of calls.filter((c) => !answered.has(c) && !c.signal.aborted)) respond(call);
      await vi.advanceTimersByTimeAsync(0);
    }
    const root = home.sessions?.items[0].metadata.title;
    const child = home.pages['children:parent']?.data?.sessions?.items[0].metadata.title;
    if (root && child && home.current.expanded.includes('parent'))
      expect(child, `seed ${seed}: ${steps.join(', ')}`).toBe(root);
    home.dispose();
    vi.useRealTimers();
  }
  // Generous, because a busy machine has taken many times longer than usual.
}, 30_000);

it('removes rows held by a slow index refresh when a new metric overtakes it', async () => {
  const { home, finish } = harness();
  await finish();
  void home.poll();
  await finish({ ...report(), listRevision: 'indexed' });
  expect(home.sessions).toBeDefined();
  home.setView({ metric: 'tokens' });
  expect(home.sessions).toBeUndefined();
  home.dispose();
});

/** Home with its history, on an entry for Cost and then one for Tokens. */
async function twoMetrics() {
  const original = history.state;
  const url = location.href;
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    const request = JSON.parse(init.body as string);
    const response = tree('r1', 'r1-all', request.list?.parent ? 'child' : 'parent');
    const { sessions, chart, options, groups, figures, undated, ...status } = response;
    return Response.json(request.statusOnly ? status : response);
  });
  const visits = homeHistory();
  const home = visits.start(visits.fresh(), (hash, data, push) =>
    history[push ? 'pushState' : 'replaceState'](data, '', hash),
  );
  await vi.waitFor(() => expect(home.sessions).toBeDefined());
  home.expand('parent');
  await vi.waitFor(() => expect(home.pages['children:parent'].data).toBeDefined());
  const cost = { state: history.state, hash: location.hash };
  home.setView({ metric: 'tokens' });
  await vi.waitFor(() => expect(home.busy).toBe(false));
  return {
    visits,
    home,
    back: () => history.replaceState(cost.state, '', cost.hash),
    end() {
      home.dispose();
      history.replaceState(original, '', url);
      vi.unstubAllGlobals();
    },
  };
}

it('gives each metric entry its own chart page on Back', async () => {
  const { visits, home, back, end } = await twoMetrics();
  home.current.chartPage = 0;
  back();
  expect(visits.move(home)).toBe(true);
  expect(home.current.view.metric).toBe('cost');
  expect(home.current.chartPage).toBeUndefined();
  expect(visits.read()?.chartPage).toBeUndefined();
  end();
});

it('keeps the child page saved for a metric entry', async () => {
  const { visits, home, back, end } = await twoMetrics();
  await home.fetchPage({ kind: 'children', parent: 'parent' }, 50);
  back();
  // The child pages differ, so Back takes the full reload, from the saved entry.
  expect(visits.move(home)).toBe(false);
  expect(visits.read()?.childOffsets).toEqual({ 'children:parent': 0 });
  end();
});
