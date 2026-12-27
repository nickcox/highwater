import type { BbPluginApi } from '@get-bb/plugin-sdk';
import { z } from 'zod';
import { hostContract, rpcContract, threadRequestSchema, type ThreadState } from './contract';
import type { ThreadSummaryResult } from './state';
import { readAnalysis } from './server/analysis';
import { hostErrorState, resolveThread } from './server/resolve';
import { threadItemContentSchema } from './state';

export { rpcContract } from './contract';
/** Replaces unpaired surrogates, which `encodeURIComponent` rejects. */
const wellFormed = (text: string) => Buffer.from(text).toString();
const responseHeaders = { 'cache-control': 'private, no-store', vary: 'If-None-Match' };

export default function highwaterPlugin(bb: BbPluginApi): void {
  const settings = bb.settings.define({
    showContextSummary: {
      type: 'boolean',
      default: true,
      label: 'Show context summary',
      description: 'Show the summary above the composer or in the thread card.',
    },
    binaryPath: {
      type: 'string',
      default: '',
      label: 'Highwater binary',
      description:
        'Choose a Highwater executable (0.9.0 or later) to skip downloads. Leave empty to try the pinned version or newer on PATH, then use the cached release or download it.',
      experimental_schema: z.string().max(4096),
    },
  });
  const host = bb.hosts.experimental_client({ contract: hostContract });
  const lifecycle = new AbortController();
  bb.onDispose(() => lifecycle.abort());
  const resolve = async (
    threadId: string,
    signal: AbortSignal,
    identified?: (providerThreadId: string) => void,
    retry = false,
  ) => {
    const { binaryPath } = await settings.get();
    return resolveThread(
      bb.sdk,
      host,
      threadId,
      binaryPath.trim() || null,
      signal,
      identified,
      retry,
    );
  };
  function failure(error: unknown): ThreadState & { state: 'error' } {
    bb.log.warn(
      `Highwater request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return {
      state: 'error',
      httpStatus: 502,
      code: 'bbUnavailable',
      message: 'bb could not load this thread’s Highwater analysis. Retry the request.',
    };
  }
  const jsonState = (state: ThreadState, session?: string) =>
    Response.json(
      state.state === 'error' ? { error: { code: state.code, message: state.message } } : state,
      {
        status: state.state === 'error' ? state.httpStatus : 409,
        headers: { ...responseHeaders, ...sessionHeader(session) },
      },
    );
  const sessionHeader = (session?: string): Record<string, string> =>
    session === undefined ? {} : { 'x-highwater-session': encodeURIComponent(session) };
  const forSession = <T extends ThreadSummaryResult>(result: T, session?: string): T =>
    session !== undefined &&
    ['ok', 'notModified', 'error', 'startFailed', 'binaryMissing', 'installing'].includes(
      result.state,
    )
      ? { ...result, session }
      : result;

  bb.http.route(
    'GET',
    '/analysis',
    async (context) => {
      const url = new URL(context.req.url);
      const parsed = threadRequestSchema.safeParse({
        threadId: url.searchParams.get('threadId'),
        ifNoneMatch: context.req.header('if-none-match') ?? null,
      });
      if (!parsed.success || url.searchParams.size !== 1)
        return Response.json(
          {
            error: {
              code: 'invalidRequest',
              message: 'Supply one valid threadId and, optionally, an If-None-Match header.',
            },
          },
          { status: 400, headers: responseHeaders },
        );
      const signal = AbortSignal.any([context.req.raw.signal, lifecycle.signal]);
      let identified: string | undefined;
      try {
        const session = await resolve(
          parsed.data.threadId,
          signal,
          (id) => (identified = wellFormed(id)),
          context.req.header('x-highwater-retry') === '1',
        );
        if (session.state !== 'resolved') return jsonState(session, identified);
        const result = await readAnalysis(
          host,
          session,
          parsed.data.ifNoneMatch,
          signal,
          (message) => {
            if (!lifecycle.signal.aborted) bb.log.warn(message);
          },
        );
        signal.throwIfAborted();
        if (result.status === 'error') return jsonState(hostErrorState(result), identified);
        const headers = {
          ...responseHeaders,
          ...sessionHeader(identified),
          etag: result.etag,
          'x-highwater-version': session.version,
        };
        if (result.status === 'notModified') return new Response(null, { status: 304, headers });
        return new Response(result.bytes, {
          headers: { ...headers, 'content-type': 'application/json', 'content-encoding': 'gzip' },
        });
      } catch (error) {
        if (signal.aborted) return new Response(null, { status: 499, headers: responseHeaders });
        return jsonState(failure(error), identified);
      }
    },
    { auth: 'local' },
  );

  bb.http.route(
    'GET',
    '/item-content',
    async (context) => {
      const query = new URL(context.req.url).searchParams;
      const parsed = threadItemContentSchema.safeParse({
        threadId: query.get('threadId'),
        nativeSessionId: query.get('nativeSessionId'),
        itemId: query.get('itemId'),
        cursor: query.get('cursor'),
      });
      if (!parsed.success || query.size !== (parsed.data.cursor === null ? 3 : 4)) {
        return Response.json(
          { error: { code: 'invalidRequest', message: 'The item content request is invalid.' } },
          { status: 400, headers: responseHeaders },
        );
      }
      const signal = AbortSignal.any([context.req.raw.signal, lifecycle.signal]);
      try {
        const { threadId, ...item } = parsed.data;
        const session = await resolve(threadId, signal);
        if (session.state !== 'resolved') return jsonState(session);
        const result = await host.call(
          'itemContent',
          { ...session.target, ...item },
          { hostId: session.hostId, signal },
        );
        signal.throwIfAborted();
        if (result.status === 'error') return jsonState(hostErrorState(result));
        return Response.json(
          { text: result.text, nextCursor: result.nextCursor },
          { headers: responseHeaders },
        );
      } catch (error) {
        if (signal.aborted) return new Response(null, { status: 499, headers: responseHeaders });
        return jsonState(failure(error));
      }
    },
    { auth: 'local' },
  );

  bb.rpc.register(rpcContract, {
    async threadLabels({ threadIds }) {
      const labels: Record<string, string> = {};
      // bb rejects the entire resolveMentions batch if any ID fails this pattern.
      const ids = [...new Set(threadIds)].filter((id) =>
        /^thr_[23456789abcdefghijkmnpqrstuvwxyz]{10}$/.test(id),
      );
      for (let start = 0; start < ids.length; start += 100) {
        const resolved = await bb.sdk.threads.resolveMentions({
          threadIds: ids.slice(start, start + 100),
        });
        for (const thread of resolved) labels[thread.threadId] = thread.label;
      }
      return labels;
    },
    async threadSummary({ threadId, ifNoneMatch }, context) {
      const signal = AbortSignal.any([context.experimental_signal, lifecycle.signal]);
      let identified: string | undefined;
      try {
        const session = await resolve(threadId, signal, (id) => (identified = wellFormed(id)));
        if (session.state !== 'resolved') return forSession(session, identified);
        const result = await host.call(
          'summary',
          { ...session.target, ifNoneMatch },
          { hostId: session.hostId, signal },
        );
        if (result.status === 'error') return forSession(hostErrorState(result), identified);
        const { usage } = await bb.sdk.threads.context({ threadId, signal });
        const currentUsage = usage
          ? { usedTokens: usage.usedTokens, contextWindowTokens: usage.modelContextWindow }
          : null;
        return forSession(
          result.status === 'notModified'
            ? { state: 'notModified' as const, etag: result.etag, usage: currentUsage }
            : {
                state: 'ok' as const,
                etag: result.etag,
                summary: result.summary,
                usage: currentUsage,
              },
          identified,
        );
      } catch (error) {
        if (signal.aborted)
          return {
            state: 'error' as const,
            httpStatus: 499,
            code: 'requestCancelled',
            message: 'The request was cancelled.',
          };
        return forSession(failure(error), identified);
      }
    },
  });
  bb.events.on('experimental_thread.events', ({ thread }) => {
    bb.realtime.publish('thread-advanced', { threadId: thread.id, idle: false });
  });
  bb.events.on('thread.idle', ({ thread }) => {
    bb.realtime.publish('thread-advanced', { threadId: thread.id, idle: true });
  });
  bb.events.on('thread.failed', ({ thread }) => {
    bb.realtime.publish('thread-advanced', { threadId: thread.id, idle: true });
  });
}
