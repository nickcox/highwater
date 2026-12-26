import { expect, it, vi } from 'vitest';
import { defaultHome, grainPreference, homeHash, parseHome } from './home-link';

it('round trips rolling, fixed and undated views independently of local preferences', () => {
  const rolling = parseHome(
    '#/home?period=30d&project=p7k2&metric=costPerPrompt&groupBy=model',
    'month',
  )!;
  expect(rolling).toEqual({
    dates: { period: '30d' },
    grain: 'month',
    selection: {},
    metric: 'perPrompt',
    group: 'model',
    filters: { project: 'p7k2' },
  });
  const fixed = parseHome(
    '#/home?from=2026-06-01&to=2026-06-30&granularity=weekly&interval=2026-06-08',
    'month',
  )!;
  expect(fixed).toMatchObject({
    dates: { period: 'fixed', from: '2026-06-01', to: '2026-06-30' },
    selection: { interval: '2026-06-08' },
    grain: 'week',
  });
  const all = parseHome(
    '#/home?period=all&undated=true&agent=a1&model=m2&provider=p3&project=p4&metric=cacheReadShare',
    'day',
  )!;
  expect(all.selection).toEqual({ undated: true });
  expect(all.metric).toBe('cacheShare');
  for (const view of [rolling, fixed, all]) expect(parseHome(homeHash(view), 'day')).toEqual(view);
  expect(parseHome('#/home', 'day')).toEqual(defaultHome('day'));
});
it('does not broaden invalid or private links', () => {
  for (const q of [
    'period=week',
    'from=2026-02-30&to=2026-03-03',
    'from=2026-06-01',
    'interval=2026-01-01&undated=true',
    'project=a&project=b',
    'project=/private/path',
    'model=',
    'text=hello',
    'zone=UTC',
    'metric=other',
    'groupBy=host',
    'granularity=yearly',
  ])
    expect(parseHome('#/home?' + q, 'day')).toBeNull();
});
it('retains manual granularity only for the visit when storage is blocked', () => {
  const blocked = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw Error();
  });
  try {
    const p = grainPreference();
    p.save('week');
    expect(p.read()).toBe('week');
    expect(grainPreference().read()).toBe('day');
  } finally {
    blocked.mockRestore();
  }
});
