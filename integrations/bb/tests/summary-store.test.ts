import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThreadAnalysis } from '../app/thread-analysis';
import { fetchThreadSummary, ThreadStateError } from '../app/client';
import type { ThreadSummaryResult } from '../state';
import type { AnalysisFetchResult } from '../vendor/highwater-embed';
import { deferred } from './helpers';

const metrics = {
  callCount: 84,
  compactionCount: 1,
  latestInputTokens: 62400,
  peakInputTokens: 90000,
};
const summary = (etag = '"v1"', usedTokens = 62400): ThreadSummaryResult => ({
  state: 'ok',
  etag,
  summary: metrics,
  usage: { usedTokens, contextWindowTokens: 200000 },
});
const analysis = (etag = '"v1"'): AnalysisFetchResult => ({
  status: 'ok',
  etag,
  analysis: { version: etag },
});
const cleanups: (() => void)[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup();
  await Promise.resolve();
  vi.useRealTimers();
});
function setup(
  load = vi.fn(async (_signal: AbortSignal, _etag: string | null) => analysis()),
  loadSummary = vi.fn(
    async (_signal: AbortSignal, _etag: string | null): Promise<ThreadSummaryResult> => summary(),
  ),
) {
  const thread = new ThreadAnalysis(load, () => {}, loadSummary);
  cleanups.push(thread.retain());
  return { thread, load, loadSummary };
}

describe('summary and analysis interests', () => {
  it('fetches only summaries for row-only subscribers, sharing one result between the card and segment', async () => {
    const { thread, load, loadSummary } = setup();
    cleanups.push(
      thread.subscribe(() => {}, 'summary'),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(load).not.toHaveBeenCalled();
    expect(loadSummary).toHaveBeenCalledTimes(1);
    expect(thread.getSnapshot().summary).toEqual(summary());
    expect(thread.getSnapshot().analysis).toBeNull();
    expect(thread.getSnapshot().cycle).toBe(0);
  });
  it('starts row and tab work in one cycle, with independent conditional tags', async () => {
    const { thread, load, loadSummary } = setup();
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(load.mock.calls[0][1]).toBeNull();
    expect(loadSummary.mock.calls[0][1]).toBeNull();
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(load).toHaveBeenCalledTimes(2);
    expect(loadSummary).toHaveBeenCalledTimes(2);
    expect(load.mock.calls[1][1]).toBe('"v1"');
    expect(loadSummary.mock.calls[1][1]).toBe('"v1"');
  });
  it('keeps figures during installation and continues polling with just the row', async () => {
    const { thread, load, loadSummary } = setup();
    const close = thread.subscribe(() => {});
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    const { analysis, summary } = thread.getSnapshot();
    load.mockRejectedValueOnce(new ThreadStateError({ state: 'installing' }));
    loadSummary.mockResolvedValue({ state: 'installing' });
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot()).toMatchObject({ analysis, summary });
    await expect(thread.read(new AbortController().signal, null, 1)).rejects.toThrow(
      'Downloading Highwater',
    );
    close();
    await vi.advanceTimersByTimeAsync(6000);
    expect(loadSummary).toHaveBeenCalledTimes(4);
    expect(thread.getSnapshot().summary).toEqual(summary);
  });
  it('queues tab work when it opens during a row-only cycle', async () => {
    const pending = deferred<ThreadSummaryResult>();
    const { thread, load, loadSummary } = setup();
    loadSummary.mockImplementationOnce(() => pending.promise);
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(2000);
    cleanups.push(thread.subscribe(() => {}));
    await vi.advanceTimersByTimeAsync(6000);
    pending.resolve(summary());
    await vi.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(1);
    expect(loadSummary).toHaveBeenCalledTimes(2);
  });
  it('cancels the tab request when hidden without cancelling a visible row', async () => {
    const a = deferred<AnalysisFetchResult>();
    const s = deferred<ThreadSummaryResult>();
    const { thread, load, loadSummary } = setup();
    load.mockImplementationOnce(() => a.promise);
    loadSummary.mockImplementationOnce(() => s.promise);
    const stopTab = thread.subscribe(() => {});
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    stopTab();
    expect(load.mock.calls[0][0].aborted).toBe(true);
    expect(loadSummary.mock.calls[0][0].aborted).toBe(false);
    a.resolve(analysis());
    s.resolve(summary());
    await vi.advanceTimersByTimeAsync(0);
    expect(thread.getSnapshot().analysis).toBeNull();
    expect(thread.getSnapshot().summary).toEqual(summary());
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(load).toHaveBeenCalledTimes(1);
    expect(loadSummary).toHaveBeenCalledTimes(2);
  });
  it('cancels a disappearing row without cancelling the tab', async () => {
    const a = deferred<AnalysisFetchResult>();
    const s = deferred<ThreadSummaryResult>();
    const { thread, load, loadSummary } = setup();
    load.mockImplementationOnce(() => a.promise);
    loadSummary.mockImplementationOnce(() => s.promise);
    cleanups.push(thread.subscribe(() => {}));
    const stopRow = thread.subscribe(() => {}, 'summary');
    await vi.advanceTimersByTimeAsync(0);
    stopRow();
    expect(load.mock.calls[0][0].aborted).toBe(false);
    expect(loadSummary.mock.calls[0][0].aborted).toBe(true);
    a.resolve(analysis());
    s.resolve(summary());
    await vi.advanceTimersByTimeAsync(0);
    expect(thread.getSnapshot().analysis?.etag).toBe('"v1"');
    expect(thread.getSnapshot().summary).toBeNull();
  });
  it('keeps current usage on an unchanged summary, including zero and missing usage', async () => {
    const { thread, loadSummary } = setup();
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    loadSummary.mockResolvedValueOnce({
      state: 'notModified',
      etag: '"v1"',
      usage: { usedTokens: 0, contextWindowTokens: 200000 },
    });
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary?.usage?.usedTokens).toBe(0);
    loadSummary.mockResolvedValueOnce({ state: 'notModified', etag: '"v1"', usage: null });
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary?.summary).toEqual(metrics);
    expect(thread.getSnapshot().summary?.usage).toBeNull();
  });
  it('clears both representations if one request sees a completed context clear', async () => {
    const { thread, loadSummary } = setup();
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    loadSummary.mockResolvedValueOnce({ state: 'noSession' });
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot()).toMatchObject({
      analysis: null,
      summary: null,
      state: { state: 'noSession' },
      summaryState: { state: 'noSession' },
    });
  });
  it('discards inconsistent ETags and retries one coherent cycle instead of showing mismatched figures', async () => {
    const { thread, load, loadSummary } = setup();
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    load.mockResolvedValueOnce(analysis('"v2"'));
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().state).toMatchObject({ state: 'error', code: 'sessionChanged' });
    expect(thread.getSnapshot().analysis?.etag).toBe('"v1"');
    expect(thread.getSnapshot().summary?.etag).toBe('"v1"');
    load.mockResolvedValueOnce(analysis('"v2"'));
    loadSummary.mockResolvedValueOnce(summary('"v2"'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().analysis?.etag).toBe('"v2"');
    expect(thread.getSnapshot().summary?.etag).toBe('"v2"');
  });
  it('does not auto-poll an analysis failure or display fresh row figures against the tab’s stale version', async () => {
    const { thread, load, loadSummary } = setup();
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    load.mockRejectedValueOnce(
      new ThreadStateError({
        state: 'error',
        httpStatus: 413,
        code: 'analysisTooLarge',
        message: 'transfer failed',
      }),
    );
    loadSummary.mockResolvedValueOnce(summary('"v2"'));
    thread.request();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(load).toHaveBeenCalledTimes(2);
    expect(thread.getSnapshot().summaryState).toMatchObject({
      state: 'error',
      message: 'transfer failed',
    });
    expect(thread.getSnapshot().summary?.etag).toBe('"v1"');
  });
  it('retries a missing session three times for a summary-only row', async () => {
    const { thread, load, loadSummary } = setup();
    loadSummary.mockResolvedValue({ state: 'sessionNotFound', providerThreadId: 'native' });
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(loadSummary).toHaveBeenCalledTimes(4);
    expect(load).not.toHaveBeenCalled();
  });
  const failure = (code: string, session?: string): ThreadSummaryResult => ({
    state: 'error',
    httpStatus: 409,
    code,
    message: code,
    ...(session ? { session } : {}),
  });
  it.each([
    'SESSION_SOURCE_CHANGED',
    'SESSION_SOURCE_UNAVAILABLE',
    'analysisTimeout',
    'processStopped',
    'connectionFailed',
  ])('keeps the figures through %s, then retries and clears the failure', async (code) => {
    const { thread, loadSummary } = setup();
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    loadSummary.mockResolvedValueOnce(failure(code));
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary?.summary).toEqual(metrics);
    expect(thread.getSnapshot().summaryState).toMatchObject({ code });
    await vi.advanceTimersByTimeAsync(2000);
    expect(loadSummary).toHaveBeenCalledTimes(3);
    expect(thread.getSnapshot().summaryState).toBeNull();
  });
  it('retries a summary request that fails in the browser, within the limit', async () => {
    const { thread, load, loadSummary } = setup();
    loadSummary.mockRejectedValue(new TypeError('Failed to fetch'));
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(20_000);
    expect(load).toHaveBeenCalledTimes(4);
    expect(loadSummary).toHaveBeenCalledTimes(4);
    expect(thread.getSnapshot().summaryState).toMatchObject({ code: 'contextUnavailable' });
  });
  it('stops retrying after three attempts and starts again for a newly opened tab', async () => {
    const { thread, load, loadSummary } = setup();
    loadSummary.mockResolvedValue(failure('SESSION_SOURCE_CHANGED'));
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(loadSummary).toHaveBeenCalledTimes(4);
    load.mockRejectedValueOnce(
      new ThreadStateError({
        state: 'error',
        httpStatus: 409,
        code: 'SESSION_SOURCE_CHANGED',
        message: 'changed',
      }),
    );
    loadSummary.mockResolvedValue(summary());
    load.mockResolvedValue(analysis());
    cleanups.push(thread.subscribe(() => {}));
    await vi.advanceTimersByTimeAsync(0);
    expect(thread.getSnapshot().analysis).toBeNull();
    expect(thread.getSnapshot().state).toMatchObject({ code: 'SESSION_SOURCE_CHANGED' });
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().analysis?.etag).toBe('"v1"');
    expect(thread.getSnapshot().state).toBeNull();
  });
  it.each(['SESSION_PARSE_FAILED', 'analysisTooLarge'])('does not retry %s', async (code) => {
    const { thread, loadSummary } = setup();
    loadSummary.mockResolvedValue(failure(code));
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(loadSummary).toHaveBeenCalledTimes(1);
  });
  it.each([
    { state: 'startFailed', message: 'could not start' },
    { state: 'binaryMissing' },
  ] as ThreadSummaryResult[])('keeps the figures through $state', async (state) => {
    const { thread, loadSummary } = setup();
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    loadSummary.mockResolvedValueOnce(state);
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary?.summary).toEqual(metrics);
  });
  it.each([
    { state: 'noSession' },
    { state: 'unknownThread' },
    { state: 'sessionNotFound', providerThreadId: 'native' },
    { state: 'error', httpStatus: 404, code: 'SESSION_NOT_FOUND', message: 'gone' },
  ] as ThreadSummaryResult[])('drops the row figures on $state $code', async (state) => {
    const { thread, loadSummary } = setup();
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    loadSummary.mockResolvedValueOnce(state);
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary).toBeNull();
  });
  it('drops both views’ figures when a failure names another session', async () => {
    const load = vi.fn(async () => ({ ...analysis(), session: 'first' }));
    const loadSummary = vi.fn(async (): Promise<ThreadSummaryResult> => ({
      ...(summary() as Extract<ThreadSummaryResult, { state: 'ok' }>),
      session: 'first',
    }));
    const { thread } = setup(load, loadSummary);
    const stopTab = thread.subscribe(() => {});
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    stopTab();
    loadSummary.mockResolvedValueOnce(failure('SESSION_SOURCE_CHANGED', 'first'));
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary).not.toBeNull();
    expect(thread.getSnapshot().analysis).not.toBeNull();
    loadSummary.mockResolvedValue(failure('SESSION_SOURCE_CHANGED', 'second'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary).toBeNull();
    expect(thread.getSnapshot().analysis).toBeNull();
  });
  const inSession = (session: string, etag = '"v1"') => ({
    ...(summary(etag) as Extract<ThreadSummaryResult, { state: 'ok' }>),
    session,
  });
  it('keeps neither session’s figures, and keeps asking, when the two requests disagree', async () => {
    const load = vi.fn(async () => ({ ...analysis(), session: 'first' }));
    const loadSummary = vi.fn(async (): Promise<ThreadSummaryResult> =>
      failure('SESSION_PARSE_FAILED', 'second'),
    );
    const { thread } = setup(load, loadSummary);
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    const changed = {
      analysis: null,
      summary: null,
      loading: false,
      state: { code: 'sessionChanged' },
      summaryState: { code: 'sessionChanged' },
    };
    expect(thread.getSnapshot()).toMatchObject(changed);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(load).toHaveBeenCalledTimes(4);
    expect(thread.getSnapshot()).toMatchObject(changed);
  });
  it('publishes neither result when two sessions report the same ETag', async () => {
    const load = vi.fn(async () => ({ ...analysis(), session: 'first' }));
    const loadSummary = vi.fn(async (): Promise<ThreadSummaryResult> => inSession('second'));
    const { thread } = setup(load, loadSummary);
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(thread.getSnapshot()).toMatchObject({
      analysis: null,
      summary: null,
      state: { code: 'sessionChanged' },
    });
    load.mockResolvedValue({ ...analysis(), session: 'second' });
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot()).toMatchObject({
      analysis: { session: 'second' },
      summary: { session: 'second' },
      state: null,
    });
  });
  it('shows the new session’s row when only the tab’s request for it fails', async () => {
    const load = vi.fn(async () => ({ ...analysis(), session: 'first' }));
    const loadSummary = vi.fn(async (): Promise<ThreadSummaryResult> => inSession('first'));
    const { thread } = setup(load, loadSummary);
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    load.mockRejectedValueOnce(new Error('transfer failed'));
    loadSummary.mockResolvedValueOnce(inSession('second', '"v2"'));
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot()).toMatchObject({
      analysis: null,
      state: { message: 'transfer failed' },
      summary: { session: 'second' },
      summaryState: null,
    });
  });
  it('does not publish a fresh row beside the tab’s older analysis when the tab’s refresh fails', async () => {
    const { thread, load, loadSummary } = setup();
    cleanups.push(
      thread.subscribe(() => {}),
      thread.subscribe(() => {}, 'summary'),
    );
    await vi.advanceTimersByTimeAsync(0);
    load.mockRejectedValueOnce(new Error('transfer failed'));
    loadSummary.mockResolvedValueOnce(summary('"v2"', 100000));
    thread.request();
    await vi.advanceTimersByTimeAsync(2000);
    expect(thread.getSnapshot().summary).toMatchObject({
      etag: '"v1"',
      usage: { usedTokens: 62400 },
    });
  });
  it('rejects an unchanged summary before any summary has been loaded', async () => {
    const { thread, loadSummary } = setup();
    loadSummary.mockResolvedValue({ state: 'notModified', etag: '"v1"', usage: null });
    cleanups.push(thread.subscribe(() => {}, 'summary'));
    await vi.advanceTimersByTimeAsync(0);
    expect(thread.getSnapshot().summaryState).toMatchObject({ state: 'error' });
    expect(thread.getSnapshot().summary).toBeNull();
  });
});

describe('cancellable summary RPC client', () => {
  it('sends only a thread ID and conditional tag through the public RPC route', async () => {
    const signal = new AbortController().signal;
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ok: true, result: summary() }));
    expect(await fetchThreadSummary('copy', 'thr_test1', signal, '"old"', fetcher)).toEqual(
      summary(),
    );
    expect(fetcher).toHaveBeenCalledWith('/api/v1/plugins/copy/rpc/threadSummary', {
      method: 'POST',
      signal,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId: 'thr_test1', ifNoneMatch: '"old"' }),
    });
  });
  it('validates states, unchanged usage and summary counts at the wire boundary', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ ok: true, result: { state: 'noSession' } }))
      .mockResolvedValueOnce(
        Response.json({ ok: true, result: { state: 'notModified', etag: '"v1"', usage: null } }),
      )
      .mockResolvedValueOnce(
        Response.json({
          ok: true,
          result: { ...summary(), summary: { ...metrics, callCount: -1 } },
        }),
      );
    const load = () =>
      fetchThreadSummary('highwater', 'thr_test1', new AbortController().signal, null, fetcher);
    expect(await load()).toEqual({ state: 'noSession' });
    expect(await load()).toMatchObject({ state: 'notModified', usage: null });
    await expect(load()).rejects.toMatchObject({ detail: { code: 'invalidResponse' } });
  });
  it('preserves RPC refusals and rejects unreadable responses', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json(
          { ok: false, error: { code: 'forbidden', message: 'Access refused' } },
          { status: 403 },
        ),
      )
      .mockResolvedValueOnce(new Response('not JSON', { status: 502 }));
    const load = () =>
      fetchThreadSummary('highwater', 'thr_test1', new AbortController().signal, null, fetcher);
    await expect(load()).rejects.toMatchObject({ detail: { code: 'forbidden', httpStatus: 403 } });
    await expect(load()).rejects.toMatchObject({ detail: { code: 'invalidResponse' } });
  });
});
