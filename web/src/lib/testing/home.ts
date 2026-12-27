import {
  unsupported,
  type Catalogue,
  type Status,
  type Report,
  type SessionRow,
  type StatisticsRequest,
  type Figures,
} from '../api/statistics';

export function catalogueResponse(
  request: StatisticsRequest,
  revision = 'off',
  calendar = true,
): Catalogue | Status {
  const { sessions, chart, groups, options, figures, undated, range, selected, ...common } = report(
    request,
    revision,
  );
  const status: Status = {
    ...common,
    status: calendar ? 'disabled' : 'calendarUnavailable',
    zone: calendar ? common.zone : null,
    today: calendar ? common.today : null,
    index: { status: 'disabled' },
  };
  if (request.statusOnly) return status;
  const item = {
    ...row('browser-smoke', 'Sanitized browser smoke fixture'),
    direct: null,
    combined: null,
    model: null,
    directModel: null,
  };
  return {
    ...status,
    catalogueOnly: calendar ? 'disabled' : 'calendar',
    options,
    sessions: unsupported(request, calendar).length
      ? null
      : request.list?.text === 'nonexistent'
        ? { total: 0, matches: 0, items: [] }
        : { ...sessions, items: [item] },
  };
}
const sample = {
  qualifying: 1,
  missingInput: 0,
  missingSecond: 0,
  missingBoth: 0,
  unavailable: 0,
  sums: [300, 5] as [number, number],
};
const figures: Figures = {
  active: 1,
  prompts: 0,
  missing: { calls: 0, prompts: 0 },
  cost: 0.4,
  tokens: 305,
  perPrompt: null,
  cacheShare: 20 / 300,
  details: {
    calls: 1,
    peakInput: 300,
    combinedEntries: 0,
    failedPlaceholders: 0,
    bounds: [0.4, 0.4],
    recorded: { qualifying: 1, bounds: [0.4, 0.4] },
    estimated: { qualifying: 0, bounds: null },
    apiEquivalent: { qualifying: 0, bounds: null },
    free: 0,
    missingTime: 0,
    missingUsage: 0,
    noPrice: 0,
    tokens: sample,
    cache: { ...sample, sums: [300, 20] },
  },
};
export function row(id: string, title: string): SessionRow {
  return {
    id,
    parent: null,
    matched: true,
    promptMatch: false,
    matches: 1,
    children: 0,
    metadata: {
      title,
      firstPrompt: null,
      isChild: false,
      gitBranch: null,
      gitBranches: [],
      moreBranches: 0,
      project: 'Atlas',
      agent: 'pi',
      started: null,
      changed: null,
      size: 100,
      durationMs: null,
    },
    read: 'ready',
    traceFallback: false,
    direct: figures.details,
    combined: figures.details,
    model: 'A',
    modelCount: 1,
    directModel: 'A',
    directModelCount: 1,
  };
}
export function report(request: StatisticsRequest = {}, revision = 'r1'): Report {
  const group = { name: 'Atlas', ref: 'p7k2' };
  const interval = { start: '2026-06-02', end: '2026-06-02' };
  return {
    generation: 'one',
    revision,
    listRevision: `${revision}-${request.list?.text ? 'filtered' : 'all'}`,
    catalogRevision: '1',
    promptRevision: '2',
    status: 'complete',
    catalogComplete: true,
    zone: 'System local',
    today: '2026-06-02',
    progress: {
      total: 1,
      checked: 1,
      conflicts: 0,
      changed: 0,
      unavailable: 0,
      missingCalls: 0,
      missingPrompts: 0,
      unreadableTraces: 0,
    },
    index: { status: 'enabled', indexed: 1, total: 1, truncated: false },
    range: interval,
    selected: interval,
    figures,
    undated: figures,
    chart: { series: [group], total: 1, items: [{ interval, figures, groups: [figures] }] },
    groups: { total: 1, items: [{ group, figures }] },
    options: { total: 1, items: [group] },
    ...(request.includeFilterOptions &&
      request.project === group.ref && { selectedOptions: { project: group } }),
    sessions: { total: 1, matches: 1, items: [row('browser-smoke', 'Synthetic session')] },
  };
}
