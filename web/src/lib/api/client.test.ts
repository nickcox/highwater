import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAnalysis, fetchPromptSearch, fetchSessions } from './client';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchAnalysis', () => {
  it('returns notModified for 304 without parsing JSON', async () => {
    const response = new Response(null, {
      status: 304,
      headers: { etag: '"analysis-v1"' },
    });
    const json = vi.spyOn(response, 'json');
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get('If-None-Match')).toBe('"analysis-v1"');
      return response;
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchAnalysis('session', undefined, '"analysis-v1"')).resolves.toEqual({
      status: 'notModified',
      etag: '"analysis-v1"',
    });
    expect(json).not.toHaveBeenCalled();
  });
});

describe('fetchSessions', () => {
  const headers = {
    etag: '"catalog-v4"',
    'X-Highwater-Server-Generation': '0123456789abcdef0123456789abcdef',
    'X-Highwater-Catalog-Revision': '18446744073709551615',
    'X-Highwater-Live-Updates': 'active',
  };

  it.each([{}, { sessions: null }, { sessions: {} }])(
    'rejects missing or malformed catalogue lists: %j',
    async (body) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json(body, { headers })),
      );
      await expect(fetchSessions()).rejects.toMatchObject({
        code: 'INVALID_CATALOG_BODY',
        status: 200,
      });
    },
  );

  it.each([
    ['-1', 'invalid'],
    ['18446744073709551616', 'out-of-range'],
  ])('rejects revision %s as %s', async (revision, reason) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json(
          { sessions: [] },
          {
            headers: { ...headers, 'X-Highwater-Catalog-Revision': revision },
          },
        ),
      ),
    );
    await expect(fetchSessions()).rejects.toMatchObject({
      code: 'INVALID_CATALOG_HEADERS',
      message: `Server returned an ${reason} catalogue revision`,
    });
  });

  it('requires an ETag even on a bodyless 304', async () => {
    const response = new Response(null, { status: 304, headers });
    const json = vi.spyOn(response, 'json');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => response),
    );
    await expect(fetchSessions()).resolves.toMatchObject({
      status: 'notModified',
      etag: headers.etag,
    });
    expect(json).not.toHaveBeenCalled();
    response.headers.delete('etag');
    await expect(fetchSessions()).rejects.toMatchObject({
      code: 'INVALID_CATALOG_HEADERS',
      status: 304,
    });
  });

  it('parses generation-scoped revision metadata as bigint', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ sessions: [] }), {
            status: 200,
            headers,
          }),
      ),
    );
    await expect(fetchSessions()).resolves.toMatchObject({
      status: 'ok',
      revision: 18446744073709551615n,
      generation: '0123456789abcdef0123456789abcdef',
    });
  });

  it('preserves structured degraded refresh errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              error: {
                code: 'CATALOG_REFRESH_UNAVAILABLE',
                message: 'catalogue refresh is unavailable',
              },
            }),
            { status: 503 },
          ),
      ),
    );
    await expect(fetchSessions()).rejects.toMatchObject({
      code: 'CATALOG_REFRESH_UNAVAILABLE',
      status: 503,
    });
  });
});

describe('fetchPromptSearch', () => {
  const result = {
    indexed: 412,
    truncated: false,
    total: 1880,
    results: [{ id: 'session', score: -7.2, snippet: '…the \uE000release\uE001 notes…' }],
  };

  it('sends the exact query text and returns the validated result', async () => {
    const fetchMock = vi.fn(async () => Response.json(result));
    vi.stubGlobal('fetch', fetchMock);
    const { signal } = new AbortController();
    await expect(fetchPromptSearch('  release + café ', signal)).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/sessions/search?q=++release+%2B+caf%C3%A9+',
      { signal, cache: 'no-store' },
    );
  });

  it.each([
    null,
    { ...result, indexed: '412' },
    { ...result, indexed: -1 },
    { ...result, total: 411 },
    { ...result, total: 1880.5 },
    { ...result, truncated: undefined },
    { ...result, results: {} },
    { ...result, results: [null] },
    { ...result, results: [{ ...result.results[0], id: '' }] },
    { ...result, results: [{ ...result.results[0], score: 'low' }] },
    { ...result, results: [{ ...result.results[0], snippet: null }] },
    { ...result, results: Array(201).fill(result.results[0]) },
  ])('rejects invalid response %j', async (body) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(body)),
    );
    await expect(fetchPromptSearch('release', new AbortController().signal)).rejects.toMatchObject({
      code: 'INVALID_PROMPT_SEARCH',
    });
  });

  it('returns null on 404 without reading the response body', async () => {
    const response = new Response('Not found', { status: 404 });
    const json = vi.spyOn(response, 'json');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => response),
    );
    await expect(fetchPromptSearch('release', new AbortController().signal)).resolves.toBeNull();
    expect(json).not.toHaveBeenCalled();
  });

  it('forwards aborts when a query becomes stale', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_input: string, { signal }: { signal: AbortSignal }) =>
          new Promise<Response>((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason), { once: true });
          }),
      ),
    );
    const controller = new AbortController();
    const stale = fetchPromptSearch('relea', controller.signal);
    controller.abort();
    await expect(stale).rejects.toMatchObject({ name: 'AbortError' });
  });
});
