import { dimensions, type Grain, type HomeView } from '../api/statistics';
const grains = { day: 'daily', week: 'weekly', month: 'monthly' } as const;
const metrics = {
  cost: 'cost',
  tokens: 'tokens',
  perPrompt: 'costPerPrompt',
  cacheShare: 'cacheReadShare',
} as const;
const preference = 'highwater.granularity.v1';
export function grainPreference() {
  let manual: Grain = 'day';
  try {
    const saved = localStorage.getItem(preference);
    if (saved === 'month' || saved === 'week') manual = saved;
  } catch {
    /* Storage is optional. */
  }
  return {
    read: () => manual,
    save(value: Grain) {
      manual = value;
      try {
        localStorage.setItem(preference, value);
      } catch {
        /* Keep the choice for this visit. */
      }
    },
  };
}
export function defaultHome(grain: Grain): HomeView {
  return {
    dates: { period: '90d' },
    grain,
    selection: {},
    metric: 'cost',
    group: 'project',
    filters: {},
  };
}
export function homeHash(view: HomeView) {
  const p = new URLSearchParams();
  if (view.dates.period === 'fixed') {
    p.set('from', view.dates.from);
    p.set('to', view.dates.to);
  } else p.set('period', view.dates.period);
  p.set('granularity', grains[view.grain]);
  if (view.selection.interval) p.set('interval', view.selection.interval);
  if (view.selection.undated) p.set('undated', 'true');
  for (const key of dimensions) {
    const ref = view.filters[key];
    if (ref) p.set(key, ref);
  }
  if (view.metric !== 'cost') p.set('metric', metrics[view.metric]);
  if (view.group !== 'project') p.set('groupBy', view.group);
  return `#/home?${p}`;
}
export const isHome = (hash: string) => /^#\/home(?:\?|$)/.test(hash);
const date = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
/** Reject the entire view rather than accidentally running a broader query. */
export function parseHome(hash: string, manual: Grain): HomeView | null {
  if (!isHome(hash) || hash.length > 4096) return null;
  const p = new URLSearchParams(hash.slice('#/home'.length));
  for (const k of p.keys())
    if (
      p.getAll(k).length !== 1 ||
      ![
        'period',
        'from',
        'to',
        'granularity',
        'interval',
        'undated',
        'metric',
        'groupBy',
        ...dimensions,
      ].includes(k)
    )
      return null;
  const v = defaultHome(manual);
  const period = p.get('period');
  if (p.has('from') || p.has('to')) {
    const from = p.get('from') ?? '',
      to = p.get('to') ?? '';
    if ((period !== null && period !== 'fixed') || !date(from) || !date(to) || from > to)
      return null;
    v.dates = { period: 'fixed', from, to };
  } else if (period === '7d' || period === '30d' || period === '90d' || period === 'all')
    v.dates = { period };
  else if (period !== null) return null;
  if (p.has('interval')) {
    const interval = p.get('interval')!;
    if (!date(interval) || p.has('undated')) return null;
    v.selection = { interval };
  }
  if (p.has('undated')) {
    if (p.get('undated') !== 'true') return null;
    v.selection = { undated: true };
  }
  for (const key of dimensions) {
    const ref = p.get(key);
    if (ref === null) continue;
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(ref)) return null;
    v.filters[key] = ref;
  }
  const grain = (Object.keys(grains) as Grain[]).find((k) => grains[k] === p.get('granularity'));
  const metric = (Object.keys(metrics) as HomeView['metric'][]).find(
    (k) => metrics[k] === p.get('metric'),
  );
  const group = dimensions.find((k) => k === p.get('groupBy'));
  if (
    (p.has('metric') && !metric) ||
    (p.has('granularity') && !grain) ||
    (p.has('groupBy') && !group)
  )
    return null;
  return { ...v, grain: grain ?? manual, metric: metric ?? v.metric, group: group ?? v.group };
}
