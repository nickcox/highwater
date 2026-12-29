export const dimensions = ['project', 'agent', 'model', 'provider'] as const;
export type Dimension = (typeof dimensions)[number];
export type Grain = 'day' | 'week' | 'month';
export type Metric = 'cost' | 'tokens' | 'perPrompt' | 'cacheShare';
export type Dates =
  { period: '7d' | '30d' | '90d' | 'all' } | { period: 'fixed'; from: string; to: string };
export type Selection =
  | { interval: string; undated?: never }
  | { undated: true; interval?: never }
  | { interval?: never; undated?: never };
export type Filters = Partial<Record<Dimension, string>>;
export interface HomeView {
  dates: Dates;
  grain: Grain;
  selection: Selection;
  metric: Metric;
  group: Dimension;
  filters: Filters;
}
export type Sort =
  | 'changed'
  | 'started'
  | 'size'
  | 'title'
  | 'project'
  | 'agent'
  | 'model'
  | 'calls'
  | 'cost'
  | 'peak'
  | 'duration';
export interface ListControls {
  text: string;
  sort: Sort;
  ascending: boolean;
  tree: boolean;
  catalogue?: boolean;
  changedToday?: boolean;
  since?: string;
  over?: number;
  unknownCost?: boolean;
}
export interface PageRequest {
  offset?: number;
  limit: number;
}
export interface StatisticsRequest extends Filters {
  period?: Dates['period'];
  from?: string;
  to?: string;
  grain?: Grain;
  interval?: string;
  undated?: boolean;
  metric?: Metric;
  group?: Dimension;
  choices?: Dimension;
  includeFilterOptions?: boolean;
  statusOnly?: boolean;
  allowCatalogueFallback?: boolean;
  revision?: string;
  listRevision?: string;
  chart?: PageRequest;
  groups?: PageRequest;
  sessions?: PageRequest;
  options?: PageRequest;
  list?: Partial<ListControls> & { parent?: string; modelSession?: string; models?: PageRequest };
}
export interface Status {
  generation: string;
  catalogRevision: string;
  promptRevision: string;
  revision: string;
  listRevision: string;
  status: 'pending' | 'disabled' | 'calendarUnavailable' | 'loading' | 'complete';
  catalogComplete: boolean;
  zone: string | null;
  today: string | null;
  progress: Record<
    | 'total'
    | 'checked'
    | 'conflicts'
    | 'changed'
    | 'unavailable'
    | 'missingCalls'
    | 'missingPrompts'
    | 'unreadableTraces',
    number
  >;
  index:
    | { status: 'enabled'; indexed: number; total: number; truncated: boolean }
    | { status: 'disabled' | 'unavailable' };
}
export interface DateRange {
  start: string;
  end: string;
}
export interface Choice {
  ref: string;
  name: string | null;
}
export interface Page<T> {
  total: number;
  items: T[];
}
type Pair = [number, number] | null;
type Charge = { qualifying: number; bounds: Pair };
type Sample = {
  qualifying: number;
  missingInput: number;
  missingSecond: number;
  missingBoth: number;
  unavailable: number;
  sums: Pair;
};
export interface Details {
  calls: number;
  peakInput: number | null;
  combinedEntries: number;
  failedPlaceholders: number;
  bounds: Pair;
  recorded: Charge;
  estimated: Charge;
  apiEquivalent: Charge;
  free: number;
  missingTime: number;
  missingUsage: number;
  noPrice: number;
  tokens: Sample;
  cache: Sample;
}
export interface Figures extends Record<Metric, number | null> {
  active: number;
  prompts: number;
  missing: { calls: number; prompts: number };
  details: Details;
}
export interface SessionRow {
  id: string;
  parent: string | null;
  matched: boolean;
  promptMatch: boolean;
  promptSnippet?: string | null;
  matches: number;
  children: number;
  direct: Details | null;
  combined: Details | null;
  model: string | null;
  modelCount: number;
  directModel: string | null;
  directModelCount: number;
  metadata: {
    title: string;
    firstPrompt: string | null;
    fallbackId?: string | null;
    isChild: boolean;
    gitBranch: string | null;
    gitBranches: string[];
    moreBranches: number;
    project: string | null;
    agent: string;
    started: string | null;
    changed: string | null;
    size: number | null;
    durationMs: number | null;
  };
  read: 'ready' | 'pending' | 'changed' | 'unavailable' | 'callsOnly' | 'promptsOnly';
  traceFallback: boolean;
}
export interface Sessions extends Page<SessionRow> {
  matches: number;
  models?: Page<Choice & { calls: number }>;
}
export interface Report extends Status {
  status: 'loading' | 'complete';
  range: DateRange | null;
  selected: DateRange | null;
  figures: Figures;
  undated: Figures;
  options: Page<Choice>;
  filterOptions?: Partial<Record<Dimension, Page<Choice>>>;
  selectedOptions?: Partial<Record<Dimension, Choice | number>>;
  chart: Page<{ interval: DateRange; figures: Figures; groups: Figures[] }> & {
    series: (Choice | { other: true })[];
  };
  groups: Page<{ group: Choice; figures: Figures }>;
  sessions: Sessions;
}
export type Catalogue = Status &
  Pick<Report, 'options' | 'filterOptions' | 'selectedOptions'> & { sessions: Sessions | null } & (
    | { catalogueOnly: 'disabled' | 'calendar' }
    | { catalogueOnly: 'calculation'; pollRevision: string; pollListRevision: string }
  );
export function unsupported(request: StatisticsRequest, calendar: boolean) {
  return [
    request.model && 'model',
    request.provider && 'provider',
    (request.list?.over !== undefined || request.list?.unknownCost) && 'cost',
    !calendar && request.list?.changedToday && 'Today',
  ].filter(Boolean);
}
export const errors = {
  staleRevision: 'Statistics changed. Refresh to try again.',
  pendingReference: 'Waiting for the selected group to finish loading.',
  unknownReference: 'The selected group is unavailable.',
  ambiguousReference: 'The selected reference matches several groups.',
  invalidRequest: 'Check the selected filters.',
  invalidRange: 'Check the date range.',
  invalidInterval: 'The interval is outside this range or does not match the granularity.',
  invalidPage: 'This page is no longer available.',
  invalidSearch: 'Shorten the search to at most 1000 characters and 64 terms.',
  tooLarge: 'The request is too large. Shorten the search.',
  unavailable: 'Statistics are unavailable. Home could not load the session list.',
  disconnected: 'Home cannot connect to the server.',
};
export type Failure = keyof typeof errors;
export class StatisticsError extends Error {
  constructor(readonly code: Failure) {
    super(errors[code]);
  }
}
function validChoice(choice: Choice) {
  return (
    typeof choice?.ref === 'string' &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(choice.ref) &&
    (choice.name === null || typeof choice.name === 'string')
  );
}

function validFilters(
  { filterOptions, selectedOptions }: Report | Catalogue,
  request: StatisticsRequest,
) {
  for (const map of [filterOptions, selectedOptions]) {
    if (map === undefined) continue;
    if (
      !request.includeFilterOptions ||
      !map ||
      typeof map !== 'object' ||
      Array.isArray(map) ||
      Object.keys(map).some((key) => !dimensions.includes(key as Dimension))
    )
      return false;
  }
  for (const dimension of dimensions) {
    const page = filterOptions?.[dimension];
    if (
      page !== undefined &&
      (!Number.isSafeInteger(page?.total) ||
        page.total < 0 ||
        !Array.isArray(page.items) ||
        page.items.length !== Math.min(page.total, 128) ||
        !page.items.every(validChoice))
    )
      return false;
    const selected = selectedOptions?.[dimension];
    if (selected === undefined) continue;
    const ref = request[dimension];
    if (!ref) return false;
    if (typeof selected === 'number') {
      if (
        !Number.isSafeInteger(selected) ||
        selected < 0 ||
        selected > 0xffffffff ||
        (page && (selected >= page.total || (selected < 128 && page.items[selected].ref !== ref)))
      )
        return false;
    } else if (
      !validChoice(selected) ||
      selected.ref !== ref ||
      (selected.name !== null && new TextEncoder().encode(selected.name).length > 1024)
    )
      return false;
  }
  return true;
}

export async function statistics(
  request: StatisticsRequest,
  signal: AbortSignal,
): Promise<Status | Report | Catalogue> {
  const response = await fetch('/api/statistics', {
    method: 'POST',
    mode: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });
  const body = await response.json().catch((error: unknown) => {
    if (!response.ok || error instanceof SyntaxError) throw new StatisticsError('unavailable');
    throw error;
  });
  if (!response.ok)
    throw new StatisticsError(
      typeof body?.error === 'string' && Object.prototype.hasOwnProperty.call(errors, body.error)
        ? body.error
        : 'unavailable',
    );
  if (
    !body?.revision ||
    !body.listRevision ||
    !body.generation ||
    !body.progress ||
    !body.index ||
    (request.allowCatalogueFallback &&
      (body.status === 'calendarUnavailable' || body.status === 'disabled') &&
      body.zone === null &&
      body.today !== null) ||
    !(
      ['pending', 'disabled', 'loading', 'complete'].includes(body.status) ||
      (request.allowCatalogueFallback && body.status === 'calendarUnavailable')
    )
  )
    throw new StatisticsError('unavailable');
  if (request.statusOnly || body.status === 'pending') {
    if (
      'sessions' in body ||
      'catalogueOnly' in body ||
      'filterOptions' in body ||
      'selectedOptions' in body
    )
      throw new StatisticsError('unavailable');
  } else if (
    'catalogueOnly' in body ||
    body.status === 'calendarUnavailable' ||
    (body.status === 'disabled' && request.allowCatalogueFallback)
  ) {
    const expected =
      body.status === 'disabled'
        ? 'disabled'
        : body.status === 'calendarUnavailable'
          ? 'calendar'
          : 'calculation';
    const blocked = unsupported(request, body.zone !== null).length > 0;
    if (
      !request.allowCatalogueFallback ||
      body.catalogueOnly !== expected ||
      (expected === 'calculation' &&
        (typeof body.pollRevision !== 'string' ||
          !body.pollRevision ||
          typeof body.pollListRevision !== 'string' ||
          !body.pollListRevision)) ||
      typeof body.catalogRevision !== 'string' ||
      (body.zone !== null && typeof body.zone !== 'string') ||
      (expected === 'calendar' && body.zone !== null) ||
      ['chart', 'groups', 'figures', 'undated'].some((key) => key in body) ||
      !validFilters(body, request) ||
      !Array.isArray(body.options?.items) ||
      !Number.isSafeInteger(body.options.total) ||
      body.options.total < body.options.items.length ||
      !body.options.items.every(validChoice) ||
      (blocked
        ? body.sessions !== null
        : !Array.isArray(body.sessions?.items) ||
          !Number.isSafeInteger(body.sessions.total) ||
          body.sessions.total < body.sessions.items.length ||
          !Number.isSafeInteger(body.sessions.matches) ||
          body.sessions.matches < 0 ||
          body.sessions.items.some(
            (row: SessionRow) => row?.direct !== null || row.combined !== null,
          ))
    )
      throw new StatisticsError('unavailable');
  } else if (body.status === 'disabled') {
    if ('sessions' in body || 'filterOptions' in body || 'selectedOptions' in body)
      throw new StatisticsError('unavailable');
  } else if (
    (request.includeFilterOptions && typeof body.catalogRevision !== 'string') ||
    !validFilters(body, request) ||
    !body.figures ||
    !body.undated ||
    !Array.isArray(body.chart?.series) ||
    [body.sessions, body.chart, body.groups, body.options].some(
      (page) => !Array.isArray(page?.items) || !Number.isSafeInteger(page.total),
    ) ||
    (request.choices && !body.options.items.every(validChoice))
  )
    throw new StatisticsError('unavailable');
  return body;
}
