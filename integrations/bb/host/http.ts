export interface HighwaterServer {
  baseUrl: string;
  lazyDiscovery?: boolean;
  lazyOpenCode?: boolean;
  generation: number;
  signal: AbortSignal;
  version: string;
  pid: number;
}

export class HostFailure extends Error {
  constructor(
    public readonly httpStatus: number,
    public readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'HostFailure';
  }
}
export function failureResult(error: unknown) {
  const failure =
    error instanceof HostFailure
      ? error
      : new HostFailure(
          502,
          'highwaterFailed',
          error instanceof Error ? error.message : String(error),
        );
  return {
    status: 'error' as const,
    httpStatus: failure.httpStatus,
    code: failure.code,
    message: failure.message,
  };
}

/** A caller can stop waiting without cancelling work shared with other callers. */
export function waitFor<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    void promise.catch(() => {});
    return Promise.reject(signal.reason);
  }
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/** The connection can fail before a stopping process is seen to have exited. */
const connectionFailed = (cause: unknown) =>
  new HostFailure(502, 'connectionFailed', 'The connection to Highwater failed.', { cause });

export async function readBody(
  response: Response,
  limit: number,
  tooLarge = () =>
    new HostFailure(413, 'analysisTooLarge', `Highwater response exceeds the ${limit}-byte limit.`),
): Promise<Buffer> {
  if (!response.body) return Buffer.alloc(0);
  if (Number(response.headers.get('content-length') ?? 0) > limit) {
    await response.body.cancel();
    throw tooLarge();
  }
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    while (true) {
      const result = await reader.read().catch((cause: unknown) => {
        throw connectionFailed(cause);
      });
      if (result.done) break;
      length += result.value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw tooLarge();
      }
      chunks.push(Buffer.from(result.value));
    }
    return Buffer.concat(chunks, length);
  } finally {
    reader.releaseLock();
  }
}

export async function highwaterError(response: Response): Promise<never> {
  let code = 'highwaterFailed';
  let message = `Highwater returned HTTP ${response.status}.`;
  const body = await readBody(response, 32 * 1024);
  try {
    const parsed = JSON.parse(body.toString('utf8'));
    if (typeof parsed?.error?.code === 'string') code = parsed.error.code;
    if (typeof parsed?.error?.message === 'string') message = parsed.error.message;
  } catch {
    // Keep the HTTP status if the body is not an API error.
  }
  throw new HostFailure(response.status >= 400 ? response.status : 502, code, message);
}

export async function request<T>(
  server: HighwaterServer,
  path: string,
  etag: string | null,
  timeoutMs: number,
  action: (response: Response, signal: AbortSignal) => Promise<T>,
  fetcher: typeof fetch = fetch,
  options: { signal?: AbortSignal; headers?: Record<string, string> } = {},
): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = AbortSignal.any(
    options.signal ? [timeout, server.signal, options.signal] : [timeout, server.signal],
  );
  try {
    const response = await fetcher(server.baseUrl + path, {
      headers: { ...options.headers, ...(etag ? { 'If-None-Match': etag } : {}) },
      signal,
      redirect: 'error',
    }).catch((error: unknown) => {
      throw signal.aborted ? error : connectionFailed(error);
    });
    signal.throwIfAborted();
    const result = await action(response, signal);
    signal.throwIfAborted();
    return result;
  } catch (error) {
    if (server.signal.aborted)
      throw new HostFailure(503, 'processStopped', 'Highwater stopped; retry the request.');
    if (timeout.aborted)
      throw new HostFailure(
        504,
        'analysisTimeout',
        'Highwater did not respond before the request timed out.',
      );
    throw error;
  }
}

export function matchesEtag(candidate: string | null, etag: string): boolean {
  return candidate?.split(',').some((value) => value.trim() === etag) ?? false;
}
