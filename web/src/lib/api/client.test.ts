import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAnalysis, fetchSessions } from './client';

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
