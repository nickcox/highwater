import { test, expect, type Page } from '@playwright/test';
import { advanceTime, stopClock } from './home-clock';
import { mockApi } from './mock-api';
import { report, row } from '../../src/lib/testing/home';
import type { StatisticsRequest } from '../../src/lib/api/statistics';

/** Every figure and title names the publication and selection it came from. */
function publication(body: StatisticsRequest, revision: number) {
  const r = report(body, `r${revision}`);
  const version = revision * 100 + (body.period === '7d' ? 7 : 0) + (body.interval ? 1 : 0);
  r.figures = { ...r.figures, active: version, cost: version, tokens: version };
  const offset = body.sessions?.offset ?? 0;
  const parent = { ...row('parent', `Parent v${version}`), children: 1 };
  const rows = Array.from({ length: 50 }, (_, i) =>
    row(`s${offset + i}`, `Session ${offset + i} v${version}`),
  );
  r.sessions = body.list?.parent
    ? { total: 1, matches: 1, items: [row('child', `Child v${version}`)] }
    : { total: 100, matches: version, items: [parent, ...rows.slice(1)] };
  return r;
}

async function setup(page: Page) {
  await mockApi(page);
  const server = { revision: 1, fail: false, posts: [] as StatisticsRequest[] };
  let held: Promise<void> | undefined;
  let release = () => {};
  await page.route('**/api/statistics', async (route) => {
    const body: StatisticsRequest = route.request().postDataJSON();
    if (!body.statusOnly) server.posts.push(body);
    const r = publication(body, server.revision);
    if (!body.statusOnly && held) await held;
    if (body.revision && body.revision !== r.revision)
      return route.fulfill({ status: 409, json: { error: 'staleRevision' } });
    if (!body.statusOnly && server.fail)
      return route.fulfill({ status: 503, json: { error: 'unavailable' } });
    const { sessions, chart, options, groups, figures, undated, selected, range, ...status } = r;
    await route.fulfill({ json: body.statusOnly ? status : r });
  });
  return {
    server,
    /** Holds reports from now on. The returned function answers just these. */
    hold() {
      held = new Promise<void>((resolve) => (release = resolve));
      return release;
    },
    respond() {
      held = undefined;
      release();
    },
  };
}

const home = (page: Page) => page.getByRole('region', { name: 'Home', exact: true });
const sessions = (page: Page) => page.getByRole('region', { name: 'Sessions' });
// The cards come before the session table, which also has a Cost (USD) button.
const card = (page: Page, name: string) =>
  home(page)
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .first();
const cards = (page: Page) => card(page, 'Tokens').locator('..');
const groupBy = (page: Page) => page.getByRole('combobox', { name: 'Group by' });

async function open(page: Page) {
  await page.goto('/#/home');
  await expect(page.getByText('100 matching sessions')).toBeVisible();
  await page.getByText('Coverage & dates').click();
}

test('a failed check keeps the list in place and announces the warning once', async ({ page }) => {
  await stopClock(page);
  const api = await setup(page);
  await open(page);
  const row = page.getByRole('button', { name: 'Session 12 v100' });
  await row.scrollIntoViewIfNeeded();
  const position = await row.boundingBox();
  let offline = true;
  await page.route('**/api/statistics', (route) => (offline ? route.abort() : route.fallback()));
  await advanceTime(page, 5000);
  const warning = page.getByRole('status').filter({ hasText: 'may be out of date' });
  await expect(warning).toBeVisible();
  const retry = warning.getByRole('button', { name: 'Retry' });
  await retry.focus();
  await advanceTime(page, 5000);
  await expect(retry).toBeFocused();
  expect(await row.boundingBox()).toEqual(position);
  await expect(card(page, 'Tokens')).toContainText('100');
  offline = false;
  api.server.revision++;
  await advanceTime(page, 5000);
  await expect(warning).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Session 12 v200' })).toBeVisible();
});

test('the warning leaves room for the pager and returns focus after Retry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await stopClock(page);
  await setup(page);
  await open(page);
  await page.route('**/api/statistics', (route) => route.abort(), { times: 1 });
  await advanceTime(page, 5000);
  const warning = page.getByRole('status').filter({ hasText: 'may be out of date' });
  const next = page.getByRole('button', { name: 'Next sessions' });
  await expect
    .poll(async () => {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const bottom = await next.evaluate((button) => button.getBoundingClientRect().bottom);
      return (await warning.boundingBox())!.y - bottom;
    })
    .toBeGreaterThanOrEqual(0);
  await warning.getByRole('button', { name: 'Retry' }).click();
  await expect(warning).toHaveCount(0);
  await expect(sessions(page).getByRole('searchbox')).toBeFocused();
});

async function openWithClock(page: Page) {
  // Pause before navigation so the first poll and the 500 ms loading delay only run on request.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(60_000);
  await open(page);
}

/** Record each distinct state of the values, so that a brief change cannot be missed. */
async function record(page: Page) {
  await home(page).evaluate((root) => {
    const seen: string[] = [];
    const text = (e: Element | null | undefined) => e?.textContent?.replace(/\s+/g, ' ').trim();
    const read = () => {
      // The cards, then the counts and coverage details that follow them.
      const grid = [...root.querySelectorAll(':scope > div')].find((e) =>
        e.querySelector(':scope > button > strong'),
      );
      const counts = grid?.nextElementSibling;
      const list = root.querySelector('[aria-label="Sessions"]');
      const state = JSON.stringify([
        ...[grid, counts, counts?.nextElementSibling].map(text),
        text(list?.querySelector('[aria-live]')),
        [...(list?.querySelectorAll('tbody tr') ?? [])].map(text),
      ]);
      if (state !== seen[seen.length - 1]) seen.push(state);
    };
    read();
    new MutationObserver(read).observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    Object.assign(window, { seen });
  });
}
const seen = (page: Page) =>
  page.evaluate(() => (window as unknown as { seen: string[] }).seen.slice());
const versions = (state: string) => [...new Set(state.match(/\bv\d+\b/g))];

for (const width of [390, 1280]) {
  test.describe(`${width} wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('a slow metric or grouping change leaves the figures and list alone', async ({ page }) => {
      const api = await setup(page);
      await openWithClock(page);
      await page.getByRole('button', { name: 'Next sessions' }).click();
      await expect(page.getByRole('button', { name: 'Session 51 v100' })).toBeVisible();
      await page.getByRole('button', { name: /^Show 1 child/ }).click();
      await expect(page.getByRole('button', { name: 'Child v100' })).toBeVisible();
      await page.evaluate(() => scrollTo(0, 700));
      const y = await page.evaluate(() => scrollY);
      await record(page);
      for (const change of [
        () => card(page, 'Tokens').dispatchEvent('click'),
        () => groupBy(page).selectOption('model'),
      ]) {
        const posts = api.server.posts.length;
        api.hold();
        await change();
        await expect(page.getByRole('region', { name: 'Breakdown' })).toHaveAttribute(
          'aria-busy',
          'true',
        );
        await page.clock.runFor(700);
        expect(await seen(page)).toHaveLength(1);
        await expect(cards(page)).toHaveAttribute('aria-busy', 'false');
        await expect(sessions(page)).toHaveAttribute('aria-busy', 'false');
        api.respond();
        await expect(page.getByRole('region', { name: 'Breakdown' })).toHaveAttribute(
          'aria-busy',
          'false',
        );
        expect(api.server.posts).toHaveLength(posts + 1);
      }
      expect(api.server.posts[api.server.posts.length - 1]).toMatchObject({
        metric: 'tokens',
        group: 'model',
        revision: 'r1',
        sessions: { offset: 50 },
      });
      expect(await seen(page)).toHaveLength(1);
      expect(await page.evaluate(() => scrollY)).toBe(y);
    });

    if (width === 390)
      test('a metric change that finds a new revision never mixes revisions', async ({ page }) => {
        const api = await setup(page);
        await openWithClock(page);
        await record(page);
        api.server.revision = 2;
        await card(page, 'Tokens').click();
        await expect(page.getByText('200 matching sessions')).toBeVisible();
        const states = await seen(page);
        expect(states.map(versions)).toEqual([['v100'], ['v200']]);
        expect(states.join()).not.toContain('Loading');
      });

    test('quick changes and refreshes never say loading', async ({ page }) => {
      const api = await setup(page);
      await openWithClock(page);
      await page.getByRole('button', { name: /^Show 1 child/ }).click();
      await expect(page.getByRole('button', { name: 'Child v100' })).toBeVisible();
      await record(page);
      // An automatic refresh, with a child row open and focused.
      await page.getByRole('button', { name: 'Child v100' }).focus();
      api.server.revision = 2;
      await page.clock.fastForward(5000);
      await expect(page.getByRole('button', { name: 'Child v200' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Child v200' })).toBeFocused();
      await page.getByRole('button', { name: '7 days' }).click();
      await expect(page.getByText('207 matching sessions')).toBeVisible();
      await expect(page.getByRole('button', { name: '7 days' })).toBeFocused();
      const cell = page.locator('[data-interval]').first();
      await cell.click();
      await expect(page.getByText('208 matching sessions')).toBeVisible();
      await expect(cell).toBeFocused();
      const states = await seen(page);
      expect(states.join()).not.toContain('Loading');
      for (const state of states) expect(versions(state)).toHaveLength(1);
    });

    if (width === 390) {
      for (const change of ['date range', 'refresh'] as const)
        test(`a slow ${change} only keeps values for the current view`, async ({ page }) => {
          const api = await setup(page);
          await openWithClock(page);
          await record(page);
          api.hold();
          const posts = api.server.posts.length;
          if (change === 'refresh') {
            api.server.revision = 2;
            await page.clock.fastForward(5000);
            await expect.poll(() => api.server.posts.length).toBe(posts + 1);
          } else await page.getByRole('button', { name: '7 days' }).click();
          await expect(cards(page)).toHaveAttribute('aria-busy', 'true');
          await expect(sessions(page)).toHaveAttribute('aria-busy', 'true');
          await page.clock.runFor(499);
          await expect(card(page, 'Cost \\(USD\\)')).toContainText('$100');
          await expect(page.getByRole('button', { name: 'Session 1 v100' })).toBeVisible();
          await page.clock.runFor(1);
          const keep = change === 'refresh';
          await expect(card(page, 'Cost \\(USD\\)')).toContainText(keep ? '$100' : 'Loading');
          await expect(page.getByText('Loading sessions…')).toHaveCount(keep ? 0 : 1);
          await expect(page.getByRole('button', { name: 'Session 1 v100' })).toHaveCount(
            keep ? 1 : 0,
          );
          api.respond();
          const version = change === 'refresh' ? 'v200' : 'v107';
          await expect(page.getByRole('button', { name: `Session 1 ${version}` })).toBeVisible();
          await expect(cards(page)).toHaveAttribute('aria-busy', 'false');
          const states = await seen(page);
          for (const state of states) expect(versions(state).length).toBeLessThanOrEqual(1);
        });

      test('a failed change does not leave old values up', async ({ page }) => {
        const api = await setup(page);
        await open(page);
        api.server.fail = true;
        await page.getByRole('button', { name: '7 days' }).click();
        await expect(card(page, 'Cost \\(USD\\)')).toContainText('Unavailable');
        await expect(page.getByRole('button', { name: 'Session 1 v100' })).toHaveCount(0);
        await expect(page.getByRole('button', { name: '7 days' })).toBeFocused();
      });
    }
    test('Back and Forward between metrics and groupings keep everything in place', async ({
      page,
    }) => {
      const api = await setup(page);
      await open(page);
      await page.getByRole('button', { name: 'Next sessions' }).click();
      await expect(page.getByRole('button', { name: 'Session 51 v100' })).toBeVisible();
      await card(page, 'Tokens').press('Enter');
      await groupBy(page).selectOption('model');
      await expect(page.getByRole('region', { name: 'Breakdown' })).toHaveAttribute(
        'aria-busy',
        'false',
      );
      await card(page, 'Tokens').focus();
      const y = await page.evaluate(() => scrollY);
      await record(page);
      for (const [move, metric, group] of [
        ['goBack', 'tokens', 'project'],
        ['goBack', 'cost', 'project'],
        ['goForward', 'tokens', 'project'],
      ] as const) {
        api.hold();
        await page[move]();
        await expect(groupBy(page)).toHaveValue(group);
        await expect
          .poll(() => api.server.posts[api.server.posts.length - 1])
          .toMatchObject({ metric, group, revision: 'r1', sessions: { offset: 50 } });
        await expect(card(page, 'Tokens')).toBeFocused();
        api.respond();
        await expect(page.getByRole('region', { name: 'Breakdown' })).toHaveAttribute(
          'aria-busy',
          'false',
        );
      }
      expect(await seen(page)).toHaveLength(1);
      expect(await page.evaluate(() => scrollY)).toBe(y);
    });

    if (width !== 390) return;
    test('a change after a slow search still shows loading after 500 ms', async ({ page }) => {
      const api = await setup(page);
      await openWithClock(page);
      api.hold();
      await page.getByRole('searchbox').fill('typed');
      await page.clock.runFor(700);
      await expect(page.getByText('Loading sessions…')).toBeVisible();
      await page.getByRole('button', { name: '7 days' }).click();
      await page.clock.runFor(500);
      await expect(card(page, 'Tokens')).toContainText('Loading', { timeout: 2000 });
      api.respond();
    });

    test('a superseded response is never shown', async ({ page }) => {
      const api = await setup(page);
      await open(page);
      await record(page);
      const late = api.hold();
      await page.getByRole('button', { name: '7 days' }).click();
      await expect.poll(() => api.server.posts[api.server.posts.length - 1].period).toBe('7d');
      api.hold();
      await page.getByRole('button', { name: '30 days' }).click();
      await expect.poll(() => api.server.posts[api.server.posts.length - 1].period).toBe('30d');
      late();
      api.respond();
      await expect(page.getByRole('button', { name: '30 days' })).toBeFocused();
      await expect(cards(page)).toHaveAttribute('aria-busy', 'false');
      expect((await seen(page)).join()).not.toContain('v107');
    });
  });
}

for (const [width, days, offered] of [
  [1280, 30, false],
  [1280, 90, true],
  [390, 30, true],
  [390, 90, true],
] as const)
  test(`wider intervals are ${offered ? '' : 'not '}offered for ${days} days at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockApi(page);
    await page.route('**/api/statistics', async (route) => {
      const r = report(route.request().postDataJSON());
      const [item] = r.chart.items;
      r.chart.total = days;
      r.chart.items = Array.from({ length: days }, (_, i) => {
        const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
        return { ...item, interval: { start: day, end: day } };
      });
      await route.fulfill({ json: r });
    });
    await page.goto('/#/home');
    await expect(page.locator('[data-interval]')).toHaveCount(days);
    const zoom = page.getByRole('button', { name: 'Widen intervals and scroll' });
    await expect(zoom).toHaveCount(offered ? 1 : 0);
    if (!offered) return;
    await zoom.click();
    const fit = page.getByRole('button', { name: 'Fit to width' });
    await expect(fit).toBeVisible();
    // It stays while zoomed in, so that the chart can be fitted again.
    await page.setViewportSize({ width: 2000, height: 800 });
    await expect(fit).toBeVisible();
  });
