import { defaultHome, grainPreference, homeHash, parseHome } from './home-link';
import { Home, visit, type Visit } from './home.svelte';
import type { HomeView, ListControls } from '../api/statistics';

const storageKey = 'highwater.sessionBrowser.v1';

function newVisit(view: HomeView) {
  const initial = visit(view);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw || raw.length > 4096) return initial;
    const saved = JSON.parse(raw);
    if (saved?.version !== 1) return initial;
    // Ignore filters left by older versions. Only sort and grouping persist.
    if (typeof saved.includeChildren === 'boolean') initial.list.tree = !saved.includeChildren;
    const sort = saved.sort;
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
      ].includes(sort?.key) &&
      ['asc', 'desc'].includes(sort.direction)
    ) {
      initial.list.sort = sort.key === 'harness' ? 'agent' : sort.key;
      initial.list.ascending = sort.direction === 'asc';
    }
  } catch {
    // Storage is optional.
  }
  return initial;
}

function saveList({ sort, ascending, tree }: ListControls) {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        version: 1,
        sort: { key: sort === 'agent' ? 'harness' : sort, direction: ascending ? 'asc' : 'desc' },
        includeChildren: !tree,
      }),
    );
  } catch {
    // Keep the preference for this visit even if storage is blocked.
  }
}

/** History contains only an entry ID and the public Home fragment. A reload loses the private fields. */
export function homeHistory() {
  const preference = grainPreference();
  const entries = new Map<string, Visit>();
  let activeEntry = '';
  const prefix = Math.random().toString(36);
  let sequence = 0;
  const fresh = () => newVisit(defaultHome(preference.read()));
  function read(): Visit | undefined {
    const { entry, origin } = history.state ?? {};
    if (typeof entry === 'string' && entries.has(entry)) return entries.get(entry);
    const view = typeof origin === 'string' && parseHome(origin, preference.read());
    return view ? newVisit(view) : undefined;
  }
  function state(origin?: Visit, reuse = false) {
    if (!origin) return { entry: '' };
    const current = history.state?.entry;
    if (reuse && current && entries.get(current) === origin)
      return { entry: current, origin: homeHash(origin.view) };
    const key = `${prefix}:${++sequence}`;
    entries.set(key, origin);
    return { entry: key, origin: homeHash(origin.view) };
  }
  function start(initial: Visit, write: (hash: string, data: unknown, push: boolean) => void) {
    function record(next: Visit, push: boolean) {
      const previous = entries.get(activeEntry);
      if (push && previous) entries.set(activeEntry, { ...previous, scroll: window.scrollY });
      const data = state(next);
      activeEntry = data.entry;
      write(homeHash(next.view), data, push);
    }
    const home = new Home(
      initial,
      (next, push) => {
        const previous = entries.get(activeEntry)?.list;
        if (
          previous &&
          (previous.sort !== next.list.sort ||
            previous.ascending !== next.list.ascending ||
            previous.tree !== next.list.tree)
        )
          saveList(next.list);
        if (push) record(next, true);
        else entries.set(activeEntry, next);
      },
      preference.save,
    );
    record(initial, false);
    home.start();
    return home;
  }
  function leave(home: Home) {
    const saved = { ...home.current, scroll: home.pendingScroll || window.scrollY };
    entries.set(activeEntry, saved);
    home.dispose();
    return saved;
  }
  /** Back or Forward to an entry that differs only in metric or grouping keeps this Home. */
  function move(home: Home) {
    const entry = history.state?.entry;
    const saved = entries.get(entry);
    const rest = ({ view: { metric, group, ...view }, childOffsets, ...visit }: Visit) =>
      JSON.stringify([view, visit.list, visit.offset, visit.expanded, childOffsets ?? {}]);
    if (!saved || rest(saved) !== rest(home.current)) return false;
    entries.set(activeEntry, { ...home.current, scroll: window.scrollY });
    activeEntry = entry;
    home.current = { ...home.current, chartPage: saved.chartPage };
    home.showView(saved.view);
    return true;
  }
  function parse(hash: string) {
    const view = parseHome(hash, preference.read());
    return view ? newVisit(view) : undefined;
  }
  return { fresh, read, state, start, leave, move, parse };
}
