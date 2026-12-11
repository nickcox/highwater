import {
  SESSION_COST_EXPLANATION,
  sessionCost,
  sessionCostCoverage,
  sessionCostValue,
  sumSubtotals,
} from './cost-assessment';
import type { CostTotals } from './types';
import type { SessionListItem as Session } from './api/client';
import { sessionTree, withAncestors } from './session-links';
import { sessionDetailLine } from './session-label';
import { formatInteger } from './context-river/format';
export interface SessionBrowserState {
  harness: 'all' | NonNullable<Session['harness']>;
  includeChildren: boolean;
  search: string;
  project: string | null;
  model: string | null;
  changed: 'any' | 'today' | '7d' | '30d' | '90d';
  cost: 'any' | 'over1' | 'over5' | 'over20' | 'unknown';
  sort: {
    key:
      | 'title'
      | 'project'
      | 'harness'
      | 'model'
      | 'changed'
      | 'started'
      | 'duration'
      | 'calls'
      | 'peak'
      | 'cost'
      | 'size';
    direction: 'asc' | 'desc';
  };
}
export const storageKey = 'highwater.sessionBrowser.v1';
export function defaults(): SessionBrowserState {
  return {
    harness: 'all',
    includeChildren: false,
    search: '',
    project: null,
    model: null,
    changed: 'any',
    cost: 'any',
    sort: { key: 'changed', direction: 'desc' },
  };
}
export function restore(raw: string | null): SessionBrowserState {
  const state = defaults();
  if (!raw || raw.length > 4096) return state;
  try {
    const value = JSON.parse(raw);
    if (value.version !== 1) return state;
    // Older saved values may contain filters. They apply only during a visit.
    if (typeof value.includeChildren === 'boolean') state.includeChildren = value.includeChildren;
    if (
      [
        'title',
        'project',
        'harness',
        'model',
        'changed',
        'started',
        'duration',
        'calls',
        'peak',
        'cost',
        'size',
      ].includes(value.sort?.key) &&
      ['asc', 'desc'].includes(value.sort?.direction)
    )
      state.sort = value.sort;
  } catch {
    /* Invalid saved preferences use defaults. */
  }
  return state;
}
export function projectOf(s: Session): string | null {
  return (
    s.workingDirectory
      ?.replace(/[\\/]+$/, '')
      .split(/[\\/]/)
      .pop() || null
  );
}
export function harnessOf(s: Session): NonNullable<Session['harness']> {
  return (
    s.harness ??
    (['vscode-copilot', 'claude-code', 'opencode', 'codex', 'copilot'].find((h) =>
      s.id.startsWith(h + '-'),
    ) as Session['harness']) ??
    'pi'
  );
}
function withoutHeadingMarker(text: string): string {
  return text.replace(/^\s*#{1,6}[ \t]+/, '');
}

export function pickerFirstPrompt(s: Session): string {
  return withoutHeadingMarker(s.firstPrompt ?? '');
}

export function projectBranchLine(s: Session): string {
  return [projectOf(s), s.gitBranch].filter(Boolean).join(' · ');
}

export function branchTooltip(s: Session): string | undefined {
  return s.gitBranches?.join('\n') ?? s.gitBranch;
}

export function matches(s: Session, text: string, models: string[] = []): boolean {
  const fields = [
    s.displayName,
    projectOf(s),
    s.workingDirectory,
    s.firstPrompt,
    s.gitBranch,
    ...(s.gitBranches ?? []),
    s.id,
    s.fileName,
    ...models,
  ]
    .join(' ')
    .toLocaleLowerCase();
  return text
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .every((word) => fields.includes(word));
}
export function activeFilters(s: SessionBrowserState): number {
  return (
    Number(!!s.project) +
    Number(!!s.model) +
    Number(s.changed !== 'any') +
    Number(s.cost !== 'any') +
    Number(s.harness !== 'all')
  );
}
export function isFigureSort(key: SessionBrowserState['sort']['key']): boolean {
  return (
    key === 'model' || key === 'calls' || key === 'peak' || key === 'cost' || key === 'duration'
  );
}

export function withoutFigureControls(s: SessionBrowserState): SessionBrowserState {
  return {
    ...s,
    model: null,
    cost: 'any',
    sort: isFigureSort(s.sort.key) ? defaults().sort : s.sort,
  };
}

export function clearFilters(s: SessionBrowserState): SessionBrowserState {
  return {
    ...s,
    harness: 'all',
    search: '',
    project: null,
    model: null,
    changed: 'any',
    cost: 'any',
  };
}
export function projects(sessions: Session[]) {
  const groups = new Map<string, { project: string; count: number; changed: number }>();
  for (const s of sessions) {
    const project = projectOf(s);
    if (!project) continue;
    const group = groups.get(project) ?? { project, count: 0, changed: 0 };
    group.count++;
    group.changed = Math.max(group.changed, Date.parse(s.modifiedAt ?? '') || 0);
    groups.set(project, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.changed - a.changed || a.project.localeCompare(b.project),
  );
}
/** Each model with the number of sessions that used it, most sessions first. */
export function models(sessions: Session[]) {
  const counts = new Map<string, number>();
  for (const s of sessions)
    for (const { model } of s.calls?.models ?? []) counts.set(model, (counts.get(model) ?? 0) + 1);
  return [...counts]
    .map(([model, count]) => ({ model, count }))
    .sort((a, b) => b.count - a.count || a.model.localeCompare(b.model));
}
function sessionsByParent(sessions: Session[]): Map<string, Session[]> {
  const children = new Map<string, Session[]>();
  for (const session of sessions) {
    const parent = session.parentReference;
    if (parent == null) continue;
    const siblings = children.get(parent);
    if (siblings) siblings.push(session);
    else children.set(parent, [session]);
  }
  return children;
}

function contributingSessions(s: Session, children: ReadonlyMap<string, Session[]>): Session[] {
  const parts = [s];
  const seen = new Set([s.id]);
  function visit(id: string) {
    for (const child of children.get(id) ?? []) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      parts.push(child);
      visit(child.id);
    }
  }
  visit(s.id);
  return parts;
}

function rowCalls(
  parts: Session[],
  note: string,
): { calls: Session['calls']; callsNote: string; callsMissing?: string } {
  if (parts.length === 1) return { calls: parts[0].calls, callsNote: '' };
  const known = parts.flatMap((p) => (p.calls ? [p.calls] : []));
  if (!known.length)
    return { calls: parts.every((p) => p.calls === null) ? null : undefined, callsNote: '' };
  const byModel = new Map<string, number>();
  for (const { model, calls } of known.flatMap((c) => c.models))
    byModel.set(model, (byModel.get(model) ?? 0) + calls);
  const peaks = known.flatMap((c) => (c.peakInput === null ? [] : [c.peakInput]));
  const missing = parts.length - known.length;
  return {
    calls: {
      count: known.reduce((sum, c) => sum + c.count, 0),
      peakInput: peaks.length ? Math.max(...peaks) : null,
      models: [...byModel]
        .map(([model, calls]) => ({ model, calls }))
        .sort((a, b) => b.calls - a.calls || a.model.localeCompare(b.model)),
    },
    callsNote: `${note}${missing ? `; ${formatInteger(missing)} without call figures` : ''}`,
    ...(missing
      ? {
          callsMissing: `${formatInteger(missing)} ${missing === 1 ? 'session' : 'sessions'} without call figures`,
        }
      : {}),
  };
}
export function callsTooltip(calls: Session['calls'], note: string): string {
  if (!calls) return calls === null ? 'No call figures available' : '';
  return [
    ...calls.models.map(
      (m) => `${m.model}: ${formatInteger(m.calls)} ${m.calls === 1 ? 'call' : 'calls'}`,
    ),
    note,
  ]
    .filter(Boolean)
    .join('\n');
}

function rowCost(sessions: Session[], note: string) {
  const parts = sessions.map((part) => part.total);
  const missing = parts.filter((part) => part == null).length;
  const incomplete = missing
    ? `${formatInteger(missing)} ${missing === 1 ? 'session' : 'sessions'} without cost figures`
    : '';
  const withNote = (details?: string | null) =>
    [SESSION_COST_EXPLANATION, note, incomplete, details].filter(Boolean).join('\n');
  const summaries = parts.flatMap((part) => (part?.kind === 'estimate' ? [part.summary] : []));
  const summary: CostTotals = {
    billed: sumSubtotals(summaries.map((part) => part.billed)),
    apiEquivalent: sumSubtotals(summaries.map((part) => part.apiEquivalent)),
    unknownCalls: summaries.reduce((total, part) => total + part.unknownCalls, 0),
    failedAttemptCalls: summaries.reduce((total, part) => total + part.failedAttemptCalls, 0),
  };
  const cost = sessionCost(summary);
  const coverage = sessionCostCoverage(summary);
  const amount = cost?.amount ?? null;
  const partial = amount !== null && (summary.unknownCalls > 0 || missing > 0);
  const costState = amount !== null ? 'value' : parts.includes(undefined) ? 'pending' : 'unknown';
  return {
    amount,
    costState,
    costValue: costState === 'pending' ? 'Pending' : sessionCostValue(cost, partial),
    costTitle: withNote([coverage, cost?.split].filter(Boolean).join('\n')),
    costPartial: partial ? [coverage, incomplete].filter(Boolean).join(' · ') : '',
    note,
  };
}
export function tooltip(s: Session): string {
  return [sessionDetailLine(s), s.fileName, s.firstPrompt].filter(Boolean).join('\n');
}
export function duration(s: Session): number | null {
  const start = Date.parse(s.startedAt ?? ''),
    end = Date.parse(s.lastActivityAt ?? '');
  return Number.isFinite(start) && Number.isFinite(end) && end >= start ? end - start : null;
}
export function formatDuration(s: Session): string {
  const ms = duration(s);
  if (ms === null) return !s.lastActivityAt && s.calls === undefined ? 'Pending' : 'Unknown';
  const minutes = ms / 60000;
  return minutes < 60
    ? `${Math.round(minutes)} min`
    : minutes < 1440
      ? `${(minutes / 60).toFixed(1)} h`
      : `${(minutes / 1440).toFixed(1)} d`;
}
export function browserEntries(
  sessions: Session[],
  state: SessionBrowserState,
  now = new Date(),
  promptMatches?: ReadonlyMap<string, string>,
) {
  const children = state.includeChildren ? null : sessionsByParent(sessions);
  const figures = new Map(
    sessions.map((s) => {
      const parts = children ? contributingSessions(s, children) : [s];
      const count = parts.length - 1;
      const note = count
        ? `Includes ${formatInteger(count)} child ${count === 1 ? 'session' : 'sessions'}`
        : '';
      return [s.id, { ...rowCost(parts, note), ...rowCalls(parts, note) }];
    }),
  );
  const modelsOf = (s: Session) => figures.get(s.id)?.calls?.models.map((m) => m.model) ?? [];
  const value = (s: Session): string | number | null => {
    switch (state.sort.key) {
      case 'title':
        return s.displayName;
      case 'project':
        return projectOf(s);
      case 'harness':
        return harnessOf(s);
      case 'model':
        return modelsOf(s)[0] ?? null;
      case 'calls':
        return figures.get(s.id)?.calls?.count ?? null;
      case 'peak':
        return figures.get(s.id)?.calls?.peakInput ?? null;
      case 'cost':
        return figures.get(s.id)?.amount ?? null;
      case 'size':
        return s.byteSize;
      case 'duration':
        return duration(s);
      default: {
        const n = Date.parse((state.sort.key === 'started' ? s.startedAt : s.modifiedAt) ?? '');
        return Number.isFinite(n) ? n : null;
      }
    }
  };
  const ordered = [...sessions].sort((a, b) => {
    const av = value(a),
      bv = value(b);
    if (av === null && bv !== null) return 1;
    if (bv === null && av !== null) return -1;
    const compare =
      av === null || bv === null
        ? 0
        : typeof av === 'string'
          ? av.localeCompare(String(bv)) ||
            // Sessions on the same model are ordered by their number of calls.
            (state.sort.key === 'model'
              ? (figures.get(a.id)?.calls?.count ?? 0) - (figures.get(b.id)?.calls?.count ?? 0)
              : 0)
          : av - Number(bv);
    return (
      compare * (state.sort.direction === 'asc' ? 1 : -1) ||
      (Date.parse(b.modifiedAt ?? '') || 0) - (Date.parse(a.modifiedAt ?? '') || 0) ||
      a.id.localeCompare(b.id)
    );
  });
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const since =
    state.changed === 'any'
      ? -Infinity
      : state.changed === 'today'
        ? midnight.getTime()
        : now.getTime() - Number(state.changed.slice(0, -1)) * 86400000;
  const project = projects(sessions).some((p) => p.project === state.project)
    ? state.project
    : null;
  const model = models(sessions).some((m) => m.model === state.model) ? state.model : null;
  const shown = (entry: { depth: number }) => state.includeChildren || entry.depth === 0;
  let entries = withAncestors(sessionTree(ordered), (s, entry) => {
    if (!promptMatches?.has(s.id) && (!shown(entry) || !matches(s, state.search, modelsOf(s))))
      return false;
    const cost = figures.get(s.id)!;
    return (
      (state.harness === 'all' || harnessOf(s) === state.harness) &&
      (!project || projectOf(s) === project) &&
      (!model || modelsOf(s).includes(model)) &&
      (state.changed === 'any' || Date.parse(s.modifiedAt ?? '') >= since) &&
      (state.cost === 'any' ||
        (state.cost === 'unknown'
          ? cost.costState === 'unknown'
          : cost.amount !== null && cost.amount > Number(state.cost.slice(4))))
    );
  }).filter(shown);
  if (state.sort.key !== 'changed') {
    const ids = new Set(entries.map(({ session }) => session.id));
    entries = ordered
      .filter((session) => ids.has(session.id))
      .map((session) => ({ session, depth: 0 }));
  }
  return entries.map((e) => ({
    ...e,
    ...figures.get(e.session.id)!,
    promptSnippet: withoutHeadingMarker(promptMatches?.get(e.session.id) ?? '') || undefined,
  }));
}

export function printableKey(event: KeyboardEvent): boolean {
  return (
    !event.isComposing &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.shiftKey &&
    Array.from(event.key).length === 1
  );
}
