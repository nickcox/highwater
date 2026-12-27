import type { WireSessionAnalysis } from '../types';
import type { KnownAgent } from '../agent-names';
import {
  parseAvailability,
  parseGeneration,
  parseRevision,
  type LiveAvailability,
} from './catalogue-metadata';

export interface SessionListItem {
  id: string;
  fileName: string;
  firstPrompt?: string;
  gitBranch?: string;
  gitBranches?: string[];
  displayName: string;
  workingDirectory: string | null;
  project?: string | null;
  startedAt: string | null;
  lastActivityAt?: string;
  byteSize: number | null;
  modifiedAt: string | null;
  harness?: KnownAgent;
  parentReference?: string | null;
  forkedFromReference?: string;
  subagentType?: string;
}

interface CatalogueResponseMetadata {
  etag: string;
  generation: string;
  revision: bigint;
  availability: LiveAvailability;
}

interface CatalogueBody {
  sessions: SessionListItem[];
}

export type SessionListResult = CatalogueResponseMetadata &
  (({ status: 'ok' } & CatalogueBody) | { status: 'notModified' });

export class ApiError extends Error {
  readonly code: string | null;
  readonly status: number;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

function parseListHeaders(response: Response): CatalogueResponseMetadata {
  const generation = parseGeneration(response.headers.get('X-Highwater-Server-Generation'));
  if (generation === null) {
    throw new ApiError(
      'Server returned an invalid catalogue generation',
      response.status,
      'INVALID_CATALOG_HEADERS',
    );
  }
  const revision = parseRevision(response.headers.get('X-Highwater-Catalog-Revision'));
  if (typeof revision !== 'bigint') {
    throw new ApiError(
      `Server returned an ${revision === 'outOfRange' ? 'out-of-range' : 'invalid'} catalogue revision`,
      response.status,
      'INVALID_CATALOG_HEADERS',
    );
  }
  const etag = response.headers.get('etag');
  if (!etag) {
    throw new ApiError(
      'Server returned a catalogue response without an ETag',
      response.status,
      'INVALID_CATALOG_HEADERS',
    );
  }
  const availability = parseAvailability(response.headers.get('X-Highwater-Live-Updates'));
  if (availability === null) {
    throw new ApiError(
      'Server returned an invalid live-update status',
      response.status,
      'INVALID_CATALOG_HEADERS',
    );
  }
  return {
    etag,
    generation,
    revision,
    availability,
  };
}

async function responseJson<T>(response: Response): Promise<T> {
  if (response.ok) {
    if (import.meta.env.DEV && typeof performance !== 'undefined')
      performance.mark('highwater-response-json-start');
    const value = (await response.json()) as T;
    if (import.meta.env.DEV && typeof performance !== 'undefined') {
      performance.mark('highwater-response-json-end');
      performance.measure(
        'highwater-response-json-parse',
        'highwater-response-json-start',
        'highwater-response-json-end',
      );
    }
    return value;
  }
  let message = `${response.status} ${response.statusText}`;
  let code: string | null = null;
  try {
    const body = (await response.json()) as ApiErrorBody;
    if (body.error?.message) message = body.error.message;
    code = body.error?.code ?? null;
  } catch {
    // Keep the useful HTTP fallback when a proxy returns a non-JSON error page.
  }
  throw new ApiError(message, response.status, code);
}

export async function fetchSessions(
  signal?: AbortSignal,
  etag?: string | null,
): Promise<SessionListResult> {
  const headers = new Headers();
  if (etag) headers.set('If-None-Match', etag);
  const response = await fetch('/api/sessions', { signal, headers });
  if (response.status !== 200 && response.status !== 304) {
    await responseJson<never>(response);
  }
  const metadata = parseListHeaders(response);
  if (response.status === 304) {
    return { ...metadata, status: 'notModified' };
  }
  const body = await responseJson<Partial<CatalogueBody> | null>(response);
  if (!Array.isArray(body?.sessions)) {
    throw new ApiError(
      'Server returned an empty catalogue body',
      response.status,
      'INVALID_CATALOG_BODY',
    );
  }
  const { sessions } = body;
  return { ...metadata, status: 'ok', sessions };
}

export type AnalysisFetchResult =
  | { status: 'ok'; analysis: WireSessionAnalysis; etag: string | null }
  | { status: 'notModified'; etag: string | null };

export interface ItemContentPage {
  text: string;
  nextCursor: string | null;
}

export type ItemContentLoader = (
  sessionId: string,
  itemId: string,
  cursor: string | null,
  signal: AbortSignal,
) => Promise<ItemContentPage>;

export const fetchItemContent: ItemContentLoader = async (sessionId, itemId, cursor, signal) => {
  const query = new URLSearchParams({ itemId });
  if (cursor !== null) query.set('cursor', cursor);
  const response = await fetch(
    `/api/sessions/${encodeURIComponent(sessionId)}/item-content?${query}`,
    { signal, cache: 'no-store' },
  );
  return responseJson<ItemContentPage>(response);
};

export async function fetchAnalysis(
  id: string,
  signal?: AbortSignal,
  etag?: string | null,
): Promise<AnalysisFetchResult> {
  const headers = new Headers({ 'X-Highwater-Preview': 'compact' });
  if (etag) headers.set('If-None-Match', etag);
  const response = await fetch(`/api/sessions/${encodeURIComponent(id)}/analysis`, {
    signal,
    headers,
  });
  if (import.meta.env.DEV && typeof performance !== 'undefined')
    performance.mark('highwater-fetch-response');
  const responseEtag = response.headers.get('etag');
  if (response.status === 304) return { status: 'notModified', etag: responseEtag };
  return {
    status: 'ok',
    analysis: await responseJson<WireSessionAnalysis>(response),
    etag: responseEtag,
  };
}
