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
