import {
  dimensions,
  unsupported,
  type Catalogue,
  statistics,
  StatisticsError,
  type Choice,
  type Dimension,
  type Failure,
  type Grain,
  type HomeView,
  type ListControls,
  type Report,
  type Selection,
  type SessionRow,
  type StatisticsRequest,
  type Status,
} from '../api/statistics';
import { homeHash } from './home-link';
import { Reading } from './home-reading.svelte';
import type { SessionBrowserState } from '../session-browser';

export interface Visit {
  view: HomeView;
  list: ListControls;
  catalogue?: SessionBrowserState;
  offset: number;
  chartOffset?: number;
  /** The chart page the user chose, or Infinity for the latest. */
  chartPage?: number;
  expanded: string[];
  childOffsets?: Record<string, number>;
  scroll: number;
  projectLabel?: string;
  // Private to this visit, never part of the URL or browser history state.
  labels?: Pick<Status, 'generation' | 'catalogRevision'> & {
    choices: Partial<Record<Dimension, Choice>>;
  };
  revision?: string;
  listRevision?: string;
}
export function visit(view: HomeView): Visit {
  return {
    view,
    list: { text: '', sort: 'changed', ascending: false, tree: true },
    offset: 0,
    expanded: [],
    scroll: 0,
  };
}
export type Auxiliary =
  | { kind: 'choices'; dimension: Dimension }
  | { kind: 'chart' | 'groups' }
  | { kind: 'children'; parent: string }
  | { kind: 'models'; id: string; tree: boolean };
export function pageKey(page: Auxiliary) {
  switch (page.kind) {
    case 'children':
      return `children:${page.parent}`;
    case 'models':
      return `models:${page.tree}:${page.id}`;
    case 'choices':
      return `choices:${page.dimension}`;
    default:
      return page.kind;
  }
}
interface PageState {
  offset: number;
  data?: Partial<Pick<Report, 'options' | 'groups' | 'chart' | 'sessions'>>;
  error?: Failure;
}
const omit = { limit: 0 };
export const sessionPageSize = 50;
function inputs(view: HomeView): StatisticsRequest {
  return {
    ...view.dates,
    grain: view.grain,
    ...view.selection,
    metric: view.metric,
    group: view.group,
    ...view.filters,
  };
}
type Publication = Pick<Status, 'generation' | 'revision' | 'zone' | 'today' | 'catalogRevision'>;
// Only status polls use these tokens. Page requests must still match the result kind.
function forPoll(result: Status | Catalogue): Status {
  return 'catalogueOnly' in result && result.catalogueOnly === 'calculation'
    ? { ...result, revision: result.pollRevision, listRevision: result.pollListRevision }
    : result;
}
function compatible(a: Publication, b: Status) {
  return (
    a.generation === b.generation &&
    a.revision === b.revision &&
    a.zone === b.zone &&
    a.today === b.today &&
    a.catalogRevision === b.catalogRevision
  );
}
function failed(error: unknown): Failure {
  return error instanceof StatisticsError ? error.code : 'unavailable';
}
// 'view' is a new metric or grouping, which only changes the chart and the breakdown.
type Refresh = 'all' | 'view' | 'selection' | 'list';
/** How long the previous values stay on screen while their replacements load. */
const slowAfter = 500;
function keepPage(key: string, refresh: Refresh) {
  if (refresh === 'all' || key === 'root' || key === 'poll') return false;
  if (refresh === 'view') return key !== 'chart' && key !== 'groups';
  if (refresh === 'selection')
    return key === 'chart' || key.startsWith('choices:') || key.startsWith('label:');
  return !key.startsWith('children:') && !key.startsWith('models:');
}

/** One instance per active Home entry. Only the Visit survives navigation. */
export class Home {
  current = $state.raw<Visit>()!;
  status = $state.raw<Status>();
  catalogue = $state.raw<Catalogue>();
  get publication() {
    return this.report ?? this.catalogue;
  }
  get blocked() {
    const { view, list } = this.current;
    return unsupported({ ...view.filters, list }, this.catalogue?.zone !== null);
  }
  clearUnsupported() {
    const { view, list } = this.current;
    const { model, provider, ...filters } = view.filters;
    const patch = {
      over: undefined,
      unknownCost: undefined,
      ...(this.catalogue?.zone === null && { changedToday: undefined }),
    };
    if (model || provider) this.setView({ filters }, { ...list, ...patch });
    else this.setList(patch);
  }
  report = $state.raw<Omit<Report, 'sessions' | 'index' | 'listRevision' | 'chart'>>();
  /** The visible full-range page stays mounted while the selected figures reload. */
  chart = $state.raw<Report['chart'] & Publication & { offset: number; range: Report['range'] }>();
  sessions = $state.raw<Report['sessions']>();
  sessionsOffset = $state(0);
  pages = $state.raw<Record<string, PageState>>({});
  private selectedOptions?: Report['selectedOptions'];
  error = $state<Failure>();
  offline = $state(false);
  busy = $state(false);
  slow = $state(false);
  /** Set while published values wait to be replaced. */
  stale = $state<Refresh>();
  private delay?: ReturnType<typeof setTimeout>;
  private overdue?: Promise<void>;
  pendingScroll = $state(0);
  viewChange = $state(0);
  private requests = new Map<string, AbortController>();
  private timer?: ReturnType<typeof setInterval>;
  private active = false;
  private invalidSearch = false;
  private lastPending?: Status;
  // A poll can overtake a slow root request, including one with a new search.
  private observed?: Status;
  // View changes replace this object. List changes remove their rows in changeList().
  private reportView?: HomeView;
  private get matchesView() {
    return !!this.publication && this.reportView === this.current.view;
  }
  readonly reading: Reading;
  constructor(
    initial: Visit,
    private changed: (next: Visit, push: boolean) => void,
    private saveGrain: (value: Grain) => void,
    private send: typeof statistics = (request, signal) =>
      statistics({ ...request, allowCatalogueFallback: true }, signal),
  ) {
    this.current = initial;
    this.reading = new Reading(send, () => void this.poll());
    this.pendingScroll = initial.scroll;
  }
  start() {
    this.active = true;
    void this.load();
    this.timer = setInterval(() => void this.poll(), 5000);
  }
  dispose() {
    this.active = false;
    clearInterval(this.timer);
    this.cancel('all');
    this.settle();
    this.reading.stop();
  }
  /** Whether the values that a page belongs to still match what was asked for. */
  fresh(key: string) {
    return !this.stale || keepPage(key, this.stale);
  }
  private settle() {
    clearTimeout(this.delay);
    this.delay = undefined;
    this.slow = false;
    this.stale = undefined;
  }
  private keptPages(refresh: Refresh) {
    return Object.fromEntries(Object.entries(this.pages).filter(([key]) => keepPage(key, refresh)));
  }
  /** Remove values that must no longer look current. */
  private drop(refresh: Refresh) {
    this.stale = undefined;
    this.pages = this.keptPages(refresh);
    this.sessions = undefined;
    if (refresh !== 'list') {
      this.report = undefined;
      this.catalogue = undefined;
      this.offline = false;
    }
    if (refresh === 'all') {
      this.chart = undefined;
      this.selectedOptions = undefined;
      this.status = undefined;
    }
  }
  private cancel(refresh: Refresh) {
    for (const [key, request] of this.requests) {
      if (keepPage(key, refresh)) continue;
      request.abort();
      this.requests.delete(key);
    }
  }
  private begin(key: string) {
    if (key === 'root') this.observed = undefined;
    this.requests.get(key)?.abort();
    const request = new AbortController();
    this.requests.set(key, request);
    return request.signal;
  }
  private remember(next: Partial<Visit>, push = false) {
    if (next.scroll === 0) {
      this.pendingScroll = 0;
      this.viewChange++;
    }
    if (next.expanded?.length === 0) next.childOffsets = undefined;
    this.current = { ...this.current, ...next };
    this.changed(this.current, push);
  }
  clearFilters() {
    const reset = {
      text: '',
      changedToday: undefined,
      since: undefined,
      over: undefined,
      unknownCost: undefined,
    };
    if (!Object.values(this.current.view.filters).some(Boolean)) {
      this.setList(reset);
      return;
    }
    // Clear shared and list filters in one history entry and one request.
    this.invalidSearch = false;
    const { text, changedToday, since, over, unknownCost } = this.current.list;
    if (text || changedToday || since || over !== undefined || unknownCost) this.removeRows();
    this.setView({ filters: {} }, { ...this.current.list, ...reset });
  }
  setView(patch: Partial<HomeView>, controls = this.current.list) {
    const previous = this.current.view;
    const view = { ...previous, ...patch };
    if (homeHash(previous) === homeHash(view)) return;
    if (patch.grain) this.saveGrain(patch.grain);
    if (view.grain !== previous.grain || patch.dates) view.selection = {};
    const keys = Object.keys(patch);
    if (keys.every((key) => key === 'metric' || key === 'group')) {
      this.showView(view, true);
      return;
    }
    const selectionOnly = keys.every((key) => key === 'selection');
    const list = { ...controls };
    if (view.filters.model || view.filters.provider) delete list.catalogue;
    this.remember(
      {
        view,
        list,
        ...(list.text !== this.current.list.text ? { listRevision: undefined } : {}),
        offset: 0,
        expanded: [],
        scroll: 0,
        chartOffset: selectionOnly ? this.current.chartOffset : 0,
        // These change which intervals the chart has.
        chartPage:
          patch.dates || patch.filters || view.grain !== previous.grain
            ? undefined
            : this.current.chartPage,
        projectLabel:
          view.filters.project === previous.filters.project ? this.current.projectLabel : undefined,
      },
      true,
    );
    this.lastPending = undefined;
    void this.load(selectionOnly ? 'selection' : 'all');
  }
  /** A new metric or grouping. The figures and the list are unaffected, so the list's page and
   * scroll position stay. */
  showView(view: HomeView, push = false) {
    this.viewChange++;
    this.remember({ view }, push);
    this.lastPending = undefined;
    void this.load('view');
  }
  filter(dimension: Dimension, choice?: Choice) {
    this.setView({ filters: { ...this.current.view.filters, [dimension]: choice?.ref } });
    if (choice) this.rememberChoice(dimension, choice);
  }
  toggle(selection: Selection) {
    const active = this.current.view.selection;
    this.setView({
      selection:
        selection.interval === active.interval && selection.undated === active.undated
          ? {}
          : selection,
    });
  }
  setList(patch: Partial<ListControls>) {
    const list = { ...this.current.list, ...patch };
    if (patch.changedToday) delete list.since;
    if (patch.since) delete list.changedToday;
    if (patch.unknownCost) delete list.over;
    if (patch.over !== undefined) delete list.unknownCost;
    const { model, provider } = this.current.view.filters;
    if (model || provider) delete list.catalogue;
    const search = list.text !== this.current.list.text;
    if (search) this.invalidSearch = false;
    this.remember({
      list,
      offset: 0,
      expanded: [],
      scroll: 0,
      ...(search ? { listRevision: undefined } : {}),
    });
    this.changeList();
  }
  page(offset: number) {
    this.remember({ offset, scroll: 0 });
    this.changeList();
  }
  // The user asked for different rows, so do not leave the old ones up.
  private removeRows() {
    this.sessions = undefined;
    this.pages = this.keptPages('list');
  }
  private changeList() {
    this.removeRows();
    void this.load('list');
  }
  expand(parent: string) {
    this.viewChange++;
    const ids = this.current.expanded;
    const open = !ids.includes(parent);
    this.remember({ expanded: open ? [...ids, parent] : ids.filter((id) => id !== parent) });
    const page = { kind: 'children', parent } as const;
    if (open) void this.fetchPage(page, this.current.childOffsets?.[pageKey(page)] ?? 0);
    else this.requests.get(pageKey(page))?.abort();
  }
  invalidate() {
    this.remember({ labels: undefined, projectLabel: undefined });
    this.drop('all');
    this.retry();
  }
  retry() {
    this.lastPending = undefined;
    void this.load();
  }
  private discardPages(remove: (key: string, page: PageState) => boolean) {
    const pages = Object.entries(this.pages);
    const kept = pages.filter(([key, page]) => !remove(key, page));
    if (kept.length !== pages.length) this.pages = Object.fromEntries(kept);
  }
  private keepResults() {
    this.remember({ listRevision: this.sessions ? this.status?.listRevision : undefined });
    // A failed list request can leave independent chart and group requests running.
    this.discardPages((key, page) => !page.data && !page.error && !this.requests.has(key));
    this.settle();
    this.busy = false;
  }
  // Automatic children inherit the retry budget of the load
  // that started them. An explicit user action always has its own retry.
  private fail(code: Failure, canRetry: boolean) {
    this.offline = false;
    if (code === 'staleRevision' && canRetry) return void this.load('all', false);
    this.error = code;
    if (code === 'unavailable' || code === 'disconnected' || code === 'staleRevision') {
      this.cancel('all');
      if (code === 'staleRevision' && this.matchesView) return this.keepResults();
      this.lastPending = undefined;
      this.drop('all');
    } else if (this.stale) this.drop(this.stale === 'view' ? 'all' : this.stale);
    this.settle();
    this.reading.stop();
    this.busy = false;
  }
  private retryList(refresh: Refresh) {
    this.remember({ listRevision: undefined });
    void this.load(refresh, false);
  }
  /** The refresh that also replaces anything an unfinished one has not. */
  private covering(refresh: Refresh): Refresh {
    const { stale } = this;
    if (refresh === 'list') refresh = stale ?? (this.publication ? 'list' : 'selection');
    else if (stale && stale !== 'list' && stale !== refresh) refresh = 'all';
    if (refresh === 'view' && !this.report) return 'all';
    return refresh === 'selection' && !this.chart ? 'all' : refresh;
  }
  private async load(requested: Refresh = 'all', canRetry = true) {
    if (!this.active) return;
    if (!this.matchesView || this.invalidSearch) this.offline = false;
    const refresh = this.covering(requested);
    const base =
      refresh === 'selection' ? this.chart : refresh === 'all' ? undefined : this.publication;
    this.cancel(refresh);
    // Children shown or still being read may belong to an older index than the next rows.
    if (refresh === 'view' && (requested === 'list' || this.stale === 'list')) {
      this.cancel('list');
      this.pages = this.keptPages('list');
      this.sessions = undefined;
    }
    this.error = this.invalidSearch ? 'invalidSearch' : undefined;
    if (this.invalidSearch && refresh === 'list') {
      this.settle();
      this.busy = false;
      return;
    }
    // Count from when values on screen first became outdated, not from the latest request.
    // A new metric or grouping outdates none, and a search removes its rows itself.
    const outdated =
      this.stale === 'all' ||
      this.stale === 'selection' ||
      (this.stale === 'list' && !!this.sessions);
    if (!this.delay || !this.stale || this.slow || (!outdated && this.stale !== refresh)) {
      clearTimeout(this.delay);
      if (this.sessions) this.slow = false;
      this.overdue = new Promise((resolve) => {
        this.delay = setTimeout(() => {
          this.slow = true;
          if (!this.matchesView && this.stale && this.stale !== 'view') this.drop(this.stale);
          resolve();
        }, slowAfter);
      });
    }
    this.stale = refresh;
    this.busy = true;
    const signal = this.begin('root');
    const { view, list, offset, chartOffset = 0, listRevision, revision } = this.current;
    const request: StatisticsRequest = {
      ...inputs(view),
      chart: refresh === 'all' || refresh === 'view' ? { offset: chartOffset, limit: 128 } : omit,
      groups: refresh === 'list' ? omit : { limit: 50 },
      options: omit,
      ...(refresh === 'all' && { includeFilterOptions: true }),
      sessions: this.invalidSearch ? omit : { offset, limit: sessionPageSize },
      revision: base?.revision,
      ...(!this.invalidSearch ? { list, listRevision: base ? listRevision : undefined } : {}),
    };
    try {
      let result: Report | Status | Catalogue;
      let shownOffset = chartOffset;
      try {
        result = await this.send(request, signal);
      } catch (error) {
        // invalidPage does not identify the missing page. Try chart zero without
        // forgetting its offset in case it is the session page that disappeared.
        if (signal.aborted || failed(error) !== 'invalidPage' || !request.chart?.offset)
          throw error;
        shownOffset = 0;
        result = await this.send({ ...request, chart: { ...request.chart, offset: 0 } }, signal);
      }
      if (signal.aborted) return;
      this.reading.note(result);
      if (this.status && this.status.generation !== result.generation) this.drop('all');
      // Replace expanded children along with the rows above them, unless that is slow.
      const children: Record<string, PageState> = {};
      if (
        this.sessions &&
        this.stale &&
        !this.slow &&
        'sessions' in result &&
        result.sessions?.items.some((row) => this.opened(row))
      ) {
        const offsets = this.current.childOffsets;
        await Promise.race([
          this.readChildren(result, result.sessions, offsets ?? {}, children, signal),
          this.overdue,
        ]);
        if (signal.aborted) return;
      }
      const observed = this.observed;
      const polled = forPoll(result);
      if (
        (observed && !compatible(observed, polled)) ||
        (base &&
          (!compatible(base, result) ||
            (request.listRevision && result.listRevision !== request.listRevision)))
      )
        throw new StatisticsError('staleRevision');
      const listChanged =
        revision !== result.revision || this.status?.listRevision !== result.listRevision;
      if (listChanged) this.cancel('list');
      this.settle();
      this.status = result;
      this.offline = false;
      this.busy = false;
      this.catalogue = 'catalogueOnly' in result ? result : undefined;
      if (!('sessions' in result)) {
        this.selectedOptions = undefined;
        this.remember({ labels: undefined, projectLabel: undefined });
        this.report = undefined;
        this.chart = undefined;
        this.sessions = undefined;
        this.pages = this.keptPages(refresh);
        return;
      }
      this.lastPending = undefined;
      this.pages = {
        ...Object.fromEntries(
          Object.entries(this.keptPages(refresh)).filter(
            ([key]) => !listChanged || keepPage(key, 'list'),
          ),
        ),
        ...children,
      };
      this.reportView = view;
      if ('catalogueOnly' in result) {
        this.report = undefined;
        this.chart = undefined;
        if (!result.sessions) this.sessions = undefined;
      } else if (refresh !== 'list') {
        const {
          sessions,
          index,
          listRevision,
          chart,
          filterOptions,
          selectedOptions,
          ...aggregates
        } = result;
        this.report = aggregates;
        if (refresh !== 'selection') this.showChart(result, shownOffset);
      }
      this.remember({
        revision: result.revision,
        listRevision: this.invalidSearch ? undefined : result.listRevision,
        ...(refresh === 'all' && this.acceptFilters(result)),
      });
      if (refresh === 'all') this.restoreLabels();
      if (!this.invalidSearch) {
        const overtaken = observed && observed.listRevision !== polled.listRevision;
        // Old rows must not stay beside new figures. The index refresh then replaces these.
        if (!overtaken || this.sessions) {
          this.sessions = result.sessions ?? undefined;
          this.sessionsOffset = offset;
        }
        if (overtaken) this.refreshIndex(observed, canRetry);
        else this.restoreChildren(canRetry);
      }
    } catch (error) {
      if (signal.aborted) return;
      if (this.matchesView && !(error instanceof StatisticsError)) {
        this.keepResults();
        this.offline = true;
        return;
      }
      const code = error instanceof StatisticsError ? error.code : 'disconnected';
      if (code === 'staleRevision' && request.listRevision && canRetry) {
        this.retryList(refresh);
        return;
      }
      if (code === 'invalidPage' && request.sessions?.offset) {
        this.remember({ offset: 0 });
        void this.load(refresh, canRetry);
        return;
      }
      if (code === 'invalidSearch' && !this.invalidSearch) {
        // Never publish unfiltered rows as search results. Only ask for aggregates
        // until the user corrects the text, including after a publication change.
        this.invalidSearch = true;
        this.sessions = undefined;
        void this.load(refresh, canRetry);
        return;
      }
      this.fail(code, canRetry || (code === 'staleRevision' && !!base && !request.listRevision));
    }
  }
  private showChart(result: Report, offset: number) {
    const { chart, range, generation, revision, zone, today, catalogRevision } = result;
    this.chart = { ...chart, range, offset, generation, revision, zone, today, catalogRevision };
    this.remember({ chartOffset: offset });
  }
  /** A full page can still omit matching branches until discovery, reads and
   * any relevant prompt search have finished. */
  get listSettled(): boolean {
    const status = this.status;
    if (
      !status?.catalogComplete ||
      (!this.catalogue &&
        (status.status !== 'complete' || status.progress.checked < status.progress.total))
    )
      return false;
    const { index } = status;
    return (
      !this.current.list.text.trim() || index.status !== 'enabled' || index.indexed >= index.total
    );
  }
  /** Walk only visible expanded paths. A missing ID on a partial page can still
   * exist on another page, so keep its intent without requesting hidden rows. */
  private restoreChildren(canRetry: boolean) {
    if (!this.sessions || !this.current.expanded.length) return;
    const visible = new Set<string>();
    const visitLevel = (level: Report['sessions']): void => {
      for (const row of level.items) {
        if (!row.children || !this.current.expanded.includes(row.id) || visible.has(row.id))
          continue;
        visible.add(row.id);
        const page = { kind: 'children', parent: row.id } as const;
        const key = pageKey(page);
        const state = this.pages[key];
        if (!state) void this.requestPage(page, this.current.childOffsets?.[key] ?? 0, canRetry);
        if (state?.data?.sessions) visitLevel(state.data.sessions);
      }
    };
    visitLevel(this.sessions);
  }
  selectedChoice(dimension: Dimension) {
    const choice = this.current.labels?.choices[dimension];
    return choice?.ref === this.current.view.filters[dimension] ? choice : undefined;
  }
  private acceptFilters(result: Report | Catalogue) {
    const { generation, catalogRevision, filterOptions, selectedOptions } = result;
    const previous = this.current.labels;
    const reuse =
      previous?.generation === generation && previous.catalogRevision === catalogRevision;
    const choices: Partial<Record<Dimension, Choice>> = {};
    this.selectedOptions = selectedOptions;
    for (const dimension of dimensions) {
      const options = filterOptions?.[dimension];
      if (options) this.pages[`choices:${dimension}`] = { offset: 0, data: { options } };
      const ref = this.current.view.filters[dimension];
      if (!ref) continue;
      const selected = selectedOptions?.[dimension];
      const choice =
        typeof selected === 'object' ? selected : options?.items.find((c) => c.ref === ref);
      choices[dimension] = choice ?? (reuse ? this.selectedChoice(dimension) : undefined);
    }
    return {
      labels: { generation, catalogRevision, choices },
      projectLabel: choices.project ? (choices.project.name ?? 'No project') : undefined,
    };
  }
  private rememberChoice(dimension: Dimension, choice: Choice) {
    if (choice.ref !== this.current.view.filters[dimension]) return;
    const labels = this.current.labels;
    this.remember({
      labels: labels && { ...labels, choices: { ...labels.choices, [dimension]: choice } },
      ...(dimension === 'project' && { projectLabel: choice.name ?? 'No project' }),
    });
  }
  private restoreLabels() {
    for (const dimension of dimensions) {
      const offset = this.selectedOptions?.[dimension];
      // The ordinary first page covers smaller offsets, even on byte-budget fallback.
      if (typeof offset !== 'number' || offset < 128 || this.selectedChoice(dimension)) continue;
      const page = this.pages[`label:${dimension}`];
      if (!page || page.error === 'unavailable' || page.error === 'staleRevision')
        void this.requestPage({ kind: 'choices', dimension }, offset, false, true);
    }
  }
  private refreshIndex(next: Status, canRetry: boolean) {
    this.remember({
      listRevision: this.catalogue?.catalogueOnly === 'calculation' ? undefined : next.listRevision,
    });
    void this.load('list', canRetry);
  }
  async poll() {
    if (!this.active || this.requests.has('poll')) return;
    const signal = this.begin('poll');
    try {
      const next = await this.send(
        {
          statusOnly: true,
          ...(this.invalidSearch ? {} : { list: { text: this.current.list.text } }),
        },
        signal,
      );
      if (signal.aborted) return;
      this.reading.note(next);
      if (
        this.status &&
        (this.status.generation !== next.generation ||
          (this.publication && next.status === 'pending') ||
          (this.report && (next.status === 'disabled' || next.status === 'calendarUnavailable')))
      ) {
        this.invalidate();
        return;
      }
      // A full load replaces the status too, so the one on screen says nothing about it.
      const prev = (this.stale === 'all' ? undefined : this.status) ?? this.lastPending;
      if (this.busy) {
        this.observed = next;
        if (!prev || compatible(forPoll(prev), next)) return;
      }
      if (
        !prev ||
        !compatible(prev, next) ||
        next.status !== prev.status ||
        this.error === 'staleRevision' ||
        this.catalogue?.catalogueOnly === 'calculation'
      ) {
        if (
          !this.chart &&
          this.error &&
          ![
            'pendingReference',
            'unavailable',
            'disconnected',
            'staleRevision',
            'invalidSearch',
          ].includes(this.error)
        ) {
          this.offline = false;
          return;
        }
        if (this.error === 'pendingReference') this.lastPending = next;
        void this.load('all', this.error !== 'staleRevision');
      } else if (
        !this.error &&
        this.publication &&
        ((!this.sessions && (!this.catalogue || !this.blocked.length)) ||
          next.listRevision !== prev.listRevision)
      ) {
        this.refreshIndex(next, true);
        this.restoreLabels();
      } else {
        this.status = next;
        this.offline = false;
        this.discardPages((key, p) => key.startsWith('children:') && p.error === 'unavailable');
        this.restoreChildren(true);
        this.restoreLabels();
      }
    } catch (error) {
      if (signal.aborted) return;
      if (this.publication && !(error instanceof StatisticsError)) {
        this.offline = true;
        return;
      }
      const code = error instanceof StatisticsError ? error.code : 'disconnected';
      if (code === 'invalidSearch' && !this.invalidSearch) {
        this.invalidSearch = true;
        this.sessions = undefined;
        void this.load('list');
      } else this.fail(code, false);
    } finally {
      if (!signal.aborted) this.requests.delete('poll');
    }
  }
  /** An automatic chart request passes canRetry false. If statistics have changed, it then keeps
   * the loaded page and leaves the next publication to try again. */
  fetchPage(page: Auxiliary, offset = 0, canRetry = true) {
    return this.requestPage(page, offset, canRetry);
  }
  private pageRequest(page: Auxiliary, offset: number, revision: string): StatisticsRequest {
    const independent = page.kind === 'chart' || page.kind === 'choices';
    const isList = page.kind === 'children' || page.kind === 'models';
    const { view, list, listRevision } = this.current;
    const request: StatisticsRequest = {
      // A calculation failure belongs to the selected interval. Dropping it
      // could return a report with a different revision for the choices.
      ...inputs(independent && !this.catalogue ? { ...view, selection: {} } : view),
      revision,
      ...(isList ? { listRevision } : {}),
      chart: omit,
      groups: omit,
      sessions: omit,
      options: omit,
    };
    const window = { offset, limit: 128 };
    switch (page.kind) {
      case 'choices':
        request.choices = page.dimension;
        request.options = window;
        break;
      case 'chart':
      case 'groups':
        request[page.kind] = window;
        break;
      case 'children':
        request.list = { ...list, tree: true, parent: page.parent };
        request.sessions = { offset, limit: sessionPageSize };
        break;
      case 'models':
        request.list = { ...list, tree: page.tree, modelSession: page.id, models: window };
        break;
    }
    return request;
  }
  private opened(row: SessionRow) {
    return !!row.children && this.current.expanded.includes(row.id);
  }
  private async readChildren(
    root: Report | Catalogue,
    level: Report['sessions'],
    offsets: Record<string, number>,
    found: Record<string, PageState>,
    signal: AbortSignal,
  ): Promise<void> {
    for (const row of level.items) {
      // Once the rows are published or removed, restoreChildren asks for what is missing.
      if (signal.aborted || !this.stale) return;
      if (!this.opened(row)) continue;
      const page = { kind: 'children', parent: row.id } as const;
      const key = pageKey(page);
      const offset = offsets[key] ?? 0;
      const request = this.pageRequest(page, offset, root.revision);
      request.listRevision = root.listRevision;
      try {
        const result = await this.send(request, signal);
        if (
          !('sessions' in result) ||
          !result.sessions ||
          !compatible(root, result) ||
          result.listRevision !== root.listRevision
        )
          continue;
        found[key] = { offset, data: { sessions: result.sessions } };
        await this.readChildren(root, result.sessions, offsets, found, signal);
      } catch {
        // restoreChildren asks again and handles the failure.
      }
    }
  }
  private async requestPage(
    page: Auxiliary,
    offset: number,
    canRetry: boolean,
    resolveLabel = false,
  ) {
    const independent = page.kind === 'chart' || page.kind === 'choices';
    const base = (independent ? this.chart : this.report) ?? this.catalogue;
    const isList = page.kind === 'children' || page.kind === 'models';
    const key = resolveLabel && page.kind === 'choices' ? `label:${page.dimension}` : pageKey(page);
    // A load in progress replaces these values, and components ask again afterwards.
    if (!this.active || !base || !this.fresh(key) || (isList && !this.sessions)) return;
    const signal = this.begin(key);
    const { listRevision } = this.current;
    const request = this.pageRequest(page, offset, base.revision);
    if (resolveLabel) request.options = { offset, limit: 1 };
    this.pages = { ...this.pages, [key]: { offset } };
    try {
      const result = await this.send(request, signal);
      if (signal.aborted) return;
      if (
        !('sessions' in result) ||
        !compatible(base, result) ||
        (isList && (!result.sessions || result.listRevision !== listRevision)) ||
        ('catalogueOnly' in result && !isList && page.kind !== 'choices')
      )
        throw new StatisticsError('staleRevision');
      const data = isList
        ? { sessions: result.sessions! }
        : page.kind === 'choices'
          ? { options: result.options }
          : 'chart' in result
            ? { [page.kind]: result[page.kind] }
            : {};
      this.pages = { ...this.pages, [key]: { offset, data } };
      if (page.kind === 'chart' && 'chart' in result) this.showChart(result, offset);
      if (page.kind === 'children') {
        this.remember({ childOffsets: { ...this.current.childOffsets, [key]: offset } });
        this.restoreChildren(canRetry);
      }
      if (page.kind === 'choices') {
        const ref = this.current.view.filters[page.dimension];
        const choice = result.options.items.find((c) => c.ref === ref);
        if (resolveLabel && !choice) throw new StatisticsError('unavailable');
        if (choice && !this.selectedChoice(page.dimension)) {
          if (!resolveLabel) this.requests.get(`label:${page.dimension}`)?.abort();
          this.rememberChoice(page.dimension, choice);
        }
      }
    } catch (error) {
      if (signal.aborted) return;
      const code = failed(error);
      this.requests.delete(key);
      // A failed filter lookup must not invalidate the report or restart other lookups.
      if (
        !(error instanceof StatisticsError) ||
        page.kind === 'choices' ||
        (page.kind === 'chart' && code === 'staleRevision' && !canRetry)
      ) {
        this.pages = { ...this.pages, [key]: { offset, error: code } };
      } else if (code === 'staleRevision' && isList && canRetry) this.retryList('list');
      else if (code === 'staleRevision' || code === 'unavailable') this.fail(code, canRetry);
      else if (page.kind === 'children' && offset && code === 'invalidPage') {
        void this.requestPage(page, 0, false);
      } else this.pages = { ...this.pages, [key]: { offset, error: code } };
    }
  }
}
