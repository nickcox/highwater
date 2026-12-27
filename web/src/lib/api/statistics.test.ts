import { afterEach, expect, it, vi } from 'vitest';
import { statistics } from './statistics';
import { report } from '../testing/home';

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
