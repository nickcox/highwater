import { z } from 'zod';
import {
  threadIdSchema,
  threadStateSchema,
  threadRequestSchema,
  threadSummaryResultSchema,
  itemContentPageSchema,
  threadItemContentSchema,
  type ThreadState,
  type ThreadSummaryResult,
} from '../state';

export class ThreadStateError extends Error {
  constructor(readonly detail: ThreadState) {
    super(
      'message' in detail
        ? detail.message
        : detail.state === 'installing'
          ? 'Downloading Highwater…'
          : detail.state,
    );
  }
}

export async function fetchThreadItemContent(
  pluginId: string,
  threadId: string,
  nativeSessionId: string,
  itemId: string,
  cursor: string | null,
  signal: AbortSignal,
) {
  const input = threadItemContentSchema.parse({ threadId, nativeSessionId, itemId, cursor });
  const query = new URLSearchParams({ threadId, nativeSessionId, itemId });
  if (input.cursor !== null) query.set('cursor', input.cursor);
  const response = await fetch(
    `/api/v1/plugins/${encodeURIComponent(pluginId)}/http/item-content?${query}`,
    { signal, credentials: 'same-origin', cache: 'no-store' },
  );
  const body: unknown = await response.json();
  if (response.ok) return itemContentPageSchema.parse(body);
  const error = errorBody.safeParse(body);
  throw new Error(
    error.success ? error.data.error.message : 'Could not load content for this thread.',
  );
}
export type ThreadAnalysisResult =
  | {
      status: 'ok';
      analysis: unknown;
      etag: string | null;
      version?: string | null;
      session?: string;
    }
  | { status: 'notModified'; etag: string | null; version?: string | null; session?: string };
const errorBody = z.object({ error: z.object({ code: z.string(), message: z.string() }) });
const summaryEnvelope = z.object({ ok: z.literal(true), result: threadSummaryResultSchema });
const failure = (httpStatus: number, code: string, message: string, session?: string) =>
  new ThreadStateError({
    state: 'error',
    httpStatus,
    code,
    message,
    ...(session === undefined ? {} : { session }),
  });

/** The public RPC wire route is used because useRpc in SDK 0.6.132 has no AbortSignal. */
export async function fetchThreadSummary(
  pluginId: string,
  threadId: string,
  signal: AbortSignal,
  etag: string | null,
  fetcher: typeof fetch = fetch,
): Promise<ThreadSummaryResult> {
  const input = threadRequestSchema.parse({ threadId, ifNoneMatch: etag });
  const response = await fetcher(
    `/api/v1/plugins/${encodeURIComponent(pluginId)}/rpc/threadSummary`,
    {
      method: 'POST',
      signal,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw failure(
      502,
      'invalidResponse',
      'bb returned an unreadable Highwater summary. Retry the request.',
    );
  }
  const parsed = summaryEnvelope.safeParse(body);
  if (response.status === 200 && parsed.success) return parsed.data.result;
  const error = errorBody.safeParse(body);
  if (error.success)
    throw failure(
      response.status >= 400 ? response.status : 502,
      error.data.error.code,
      error.data.error.message,
    );
  throw failure(
    502,
    'invalidResponse',
    'bb returned an invalid Highwater summary. Retry the request.',
  );
}

export async function fetchThreadAnalysis(
  pluginId: string,
  threadId: string,
  signal: AbortSignal,
  etag: string | null,
  fetcher: typeof fetch = fetch,
  retry = false,
): Promise<ThreadAnalysisResult> {
  threadIdSchema.parse(threadId);
  const response = await fetcher(
    `/api/v1/plugins/${encodeURIComponent(pluginId)}/http/analysis?threadId=${encodeURIComponent(threadId)}`,
    {
      signal,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        ...(etag ? { 'If-None-Match': etag } : {}),
        ...(retry ? { 'X-Highwater-Retry': '1' } : {}),
      },
    },
  );
  const nextEtag = response.headers.get('etag');
  const version = response.headers.get('x-highwater-version');
  const named = response.headers.get('x-highwater-session');
  const session = named === null ? undefined : decodeURIComponent(named);
  const identity = session === undefined ? {} : { session };
  if (response.status === 304)
    return { status: 'notModified', etag: nextEtag ?? etag, version, ...identity };
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw failure(
      502,
      'invalidResponse',
      'bb returned an unreadable Highwater response. Retry the request.',
      session,
    );
  }
  if (response.status === 200)
    return { status: 'ok', analysis: body, etag: nextEtag, version, ...identity };
  if (response.status === 409) {
    const state = threadStateSchema.safeParse(body);
    if (state.success) throw new ThreadStateError(state.data);
  }
  const error = errorBody.safeParse(body);
  if (error.success)
    throw failure(response.status, error.data.error.code, error.data.error.message, session);
  throw failure(
    response.status >= 400 ? response.status : 502,
    'invalidResponse',
    'bb could not load this Highwater analysis. Retry the request.',
    session,
  );
}

export async function fetchThreadLabels(
  pluginId: string,
  threadIds: string[],
  signal: AbortSignal,
): Promise<Record<string, string>> {
  const response = await fetch(`/api/v1/plugins/${encodeURIComponent(pluginId)}/rpc/threadLabels`, {
    method: 'POST',
    signal,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ threadIds }),
  });
  const body = z
    .object({ ok: z.literal(true), result: z.record(z.string(), z.string()) })
    .parse(await response.json());
  if (!response.ok) throw new Error('Could not load thread titles.');
  return body.result;
}
