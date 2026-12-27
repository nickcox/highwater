import { afterEach, expect, it, vi } from 'vitest';
import { statistics } from './statistics';
import { catalogueResponse, report } from '../testing/home';

it('requires opt-in and never accepts rows for unapplied catalogue filters', async () => {
  const signal = new AbortController().signal;
  const request = { allowCatalogueFallback: true };
  const rows = catalogueResponse(request);
  const fetcher = vi.fn().mockImplementation(() => Promise.resolve(Response.json(rows)));
  vi.stubGlobal('fetch', fetcher);
  await expect(statistics(request, signal)).resolves.toEqual(rows);
  for (const invalid of [
    {},
    { ...request, statusOnly: true },
    { ...request, model: 'saved' },
    { ...request, provider: 'saved' },
    { ...request, list: { over: 0 } },
    { ...request, list: { unknownCost: true } },
  ]) {
    await expect(statistics(invalid, signal)).rejects.toMatchObject({ code: 'unavailable' });
  }
  const today = { ...request, list: { changedToday: true } };
  const blocked = catalogueResponse(today, 'calendar', false);
  fetcher.mockResolvedValueOnce(Response.json(blocked));
  await expect(statistics(today, signal)).resolves.toEqual(blocked);
  fetcher.mockResolvedValueOnce(Response.json({ ...blocked, today: '2026-06-02' }));
  await expect(statistics(today, signal)).rejects.toMatchObject({ code: 'unavailable' });
  for (const invalid of [
    blocked,
    { ...rows, figures: report().figures },
    { ...rows, status: 'pending' },
    { ...rows, catalogueOnly: 'calendar' },
    { ...rows, sessions: report().sessions },
  ]) {
    fetcher.mockResolvedValueOnce(Response.json(invalid));
    await expect(statistics(request, signal)).rejects.toMatchObject({ code: 'unavailable' });
  }
});

it('requires both status tokens for a calculation fallback', async () => {
  const body = {
    ...catalogueResponse({}),
    status: 'complete',
    catalogueOnly: 'calculation',
    pollRevision: 'publication',
    pollListRevision: 'search',
  };
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const send = () => statistics({ allowCatalogueFallback: true }, new AbortController().signal);
  fetcher.mockResolvedValueOnce(Response.json(body));
  await expect(send()).resolves.toEqual(body);
  for (const key of ['pollRevision', 'pollListRevision']) {
    fetcher.mockResolvedValueOnce(Response.json({ ...body, [key]: undefined }));
    await expect(send()).rejects.toMatchObject({ code: 'unavailable' });
  }
});

afterEach(() => vi.unstubAllGlobals());
it('sends searches only in the same-origin private POST body', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json(report()));
  vi.stubGlobal('fetch', fetcher);
  const signal = new AbortController().signal;
  const input = { list: { text: 'private words' } };
  await expect(statistics(input, signal)).resolves.toEqual(report());
  expect(fetcher).toHaveBeenCalledWith('/api/statistics', {
    signal,
    method: 'POST',
    cache: 'no-store',
    mode: 'same-origin',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
});
const choice = { ref: 'saved', name: null };
const first = {
  total: 129,
  items: Array.from({ length: 128 }, (_, i) => ({ ref: `m${i}`, name: `Model ${i}` })),
};
const request = { includeFilterOptions: true, model: choice.ref };
it.each([choice, 128])('accepts a bounded first page with selection %j', async (model) => {
  const body = { ...report(), filterOptions: { model: first }, selectedOptions: { model } };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body)));
  await expect(statistics(request, new AbortController().signal)).resolves.toEqual(body);
});
it.each([
  { catalogRevision: null },
  { filterOptions: null },
  { filterOptions: [] },
  { filterOptions: { unexpected: first } },
  ...[
    null,
    {},
    { total: 1, items: null },
    { total: -1, items: [] },
    { total: 1.1, items: [] },
    { total: 2, items: [choice] },
    { total: 129, items: [...first.items, choice] },
    { total: 1, items: [{ ref: 'saved', name: 3 }] },
  ].map((model) => ({ filterOptions: { model } })),
  { selectedOptions: null },
  { selectedOptions: { project: choice } },
  ...[
    null,
    false,
    {},
    { ref: 'saved' },
    { ref: 'other', name: 'Wrong' },
    { ref: 'saved', name: [] },
    { ref: 'saved', name: 'é'.repeat(513) },
    -1,
    0.5,
    2 ** 32,
    129,
    0,
  ].map((model) => ({ filterOptions: { model: first }, selectedOptions: { model } })),
])('rejects malformed filter metadata %# as unavailable', async (fields) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ...report(), ...fields })));
  await expect(statistics(request, new AbortController().signal)).rejects.toMatchObject({
    code: 'unavailable',
  });
});

it.each([
  'pendingReference',
  'unknownReference',
  'ambiguousReference',
  'staleRevision',
  'invalidInterval',
  'invalidSearch',
  'invalidPage',
  'tooLarge',
  'unavailable',
  'private server detail',
  'constructor',
])('only exposes known failure codes: %s', async (error) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error }, { status: 409 })));
  await expect(statistics({}, new AbortController().signal)).rejects.toMatchObject({
    code: error === 'private server detail' || error === 'constructor' ? 'unavailable' : error,
  });
});
