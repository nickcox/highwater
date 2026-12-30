import { test, expect, type Page } from '@playwright/test';
import { advanceTime, stopClock } from './home-clock';
import { mockApi } from './mock-api';
import { report } from '../../src/lib/testing/home';
import type { Status, StatisticsRequest } from '../../src/lib/api/statistics';

interface Server {
  total: number;
  catalogComplete: boolean;
  checked: number;
  changed: number;
  revision: number;
  /** Publish a new revision with every status check, as a long scan does. */
  scanning: boolean;
}
const total = 2861;

async function setup(page: Page, initial: Partial<Server> = {}) {
  await mockApi(page);
  const server: Server = {
    total,
    catalogComplete: true,
    checked: initial.total ?? total,
    changed: 0,
    revision: 1,
    scanning: false,
    ...initial,
  };
  const checks: Status['status'][] = [];
  const reports: StatisticsRequest[] = [];
  let held: Promise<void> | undefined;
  let release = () => {};
  await page.route('**/api/statistics', async (route) => {
    const body: StatisticsRequest = route.request().postDataJSON();
    if (body.statusOnly && server.scanning) server.revision++;
    const r = report(body, `r${server.revision}`);
    r.status = server.checked < server.total || !server.catalogComplete ? 'loading' : 'complete';
    r.catalogComplete = server.catalogComplete;
    r.progress = {
      ...r.progress,
      total: server.total,
      checked: server.checked,
      changed: server.changed,
    };
    if (body.statusOnly) checks.push(r.status);
    else reports.push(body);
    if (!body.statusOnly) await held;
    const { sessions, chart, options, groups, figures, undated, selected, range, ...status } = r;
    await route.fulfill({ json: body.statusOnly ? status : r });
  });
  return {
    server,
    checks,
    get lastCheck() {
      return checks[checks.length - 1];
    },
    reports,
    change(next: Partial<Server>) {
      Object.assign(server, next, { revision: server.revision + 1 });
    },
    hold() {
      held = new Promise<void>((resolve) => (release = resolve));
    },
    respond() {
      held = undefined;
      release();
    },
  };
}

const header = (page: Page) => page.getByTestId('live-status');
const home = (page: Page) => page.getByRole('region', { name: 'Home', exact: true });
const announced = (page: Page) => page.getByRole('status', { name: 'Reading progress' });
const watching = 'Watching for changes';
const ring = (page: Page) => page.locator('.reading-ring');

/** Record every header text and position of the page's parts, from now on. */
async function record(page: Page) {
  await page.evaluate(() => {
    const texts: string[] = [];
    const times: number[] = [];
    const places: string[] = [];
    const read = () => {
      const text = document.querySelector('[data-testid="live-status"]')?.textContent?.trim();
      if (text && text !== texts[texts.length - 1]) {
        texts.push(text);
        times.push(Date.now());
      }
      const parts = [
        document.querySelector('.titlebar'),
        document.querySelector('[aria-label="Date range"]'),
        document.querySelector('[aria-label="Agent"]'),
        document.querySelector('[aria-label="Home"] > div[aria-busy]'),
      ];
      if (parts.some((part) => !part)) return;
      const place = JSON.stringify(
        parts.map((part) => {
          const box = part!.getBoundingClientRect();
          return [box.top + scrollY, box.height];
        }),
      );
      if (place !== places[places.length - 1]) places.push(place);
    };
    const frame = () => {
      read();
      requestAnimationFrame(frame);
    };
    new MutationObserver(read).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    frame();
    Object.assign(window, { texts, places, times });
  });
}
const snapshot = (page: Page) =>
  page.evaluate(() => {
    const { texts, places, times } = window as unknown as {
      texts: string[];
      places: string[];
      times: number[];
    };
    return { texts, places, times };
  });

async function recorded(page: Page) {
  // Style changes do not notify the text observer. Let the next frame measure them.
  await page.clock.runFor(16);
  return snapshot(page);
}

async function open(page: Page) {
  await page.goto('/#/home');
  await expect(page.getByText('1 matching session')).toBeVisible();
  await expect(header(page)).toHaveText(watching);
}
async function onset(page: Page) {
  await advanceTime(page, 1000);
  await expect(header(page)).toHaveText(watching);
  expect((await snapshot(page)).texts).toEqual([watching]);
  await expect(ring(page)).toHaveCount(0);
  await advanceTime(page, 1000);
}

test('short work is not mentioned and moves nothing', async ({ page }) => {
  const api = await setup(page);
  await stopClock(page);
  await open(page);
  await record(page);
  api.change({ checked: total - 100, changed: 100 });
  await advanceTime(page, 5000);
  expect(api.lastCheck).toBe('loading');
  await advanceTime(page, 500);
  api.change({ checked: total, changed: 0 });
  await advanceTime(page, 500);
  expect(api.lastCheck).toBe('complete');
  await advanceTime(page, 2500);
  const { texts, places } = await recorded(page);
  expect(texts).toEqual([watching]);
  expect(places).toHaveLength(1);
  await expect(announced(page)).toHaveText('');
  await expect(home(page)).not.toContainText(/incomplete|during reading/);
});

for (const width of [320, 390, 1280]) {
  test(`long work is shown in the header without moving anything at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const api = await setup(page);
    await stopClock(page);
    await open(page);
    await record(page);
    api.change({ checked: 1200 });
    await advanceTime(page, 5000);
    expect(api.lastCheck).toBe('loading');
    const since = await page.evaluate(() => Date.now());
    await onset(page);
    await expect(header(page)).toHaveText('Reading sessions: 1,200 of 2,861');
    const logo = page.getByRole('link', { name: 'Highwater Home' });
    await expect(logo).toHaveAttribute('title', 'Highwater');
    await expect(logo).toHaveText('');
    const mark = (await logo.boundingBox())!;
    expect(mark).toMatchObject({ width: 34, height: 34 });
    const theme = (await page.locator('.theme-controls').boundingBox())!;
    const copy = (await page.getByRole('button', { name: 'Copy view link' }).boundingBox())!;
    const progress = (await page.locator('.status-row').boundingBox())!;
    const centre = (box: typeof mark) => box.y + box.height / 2;
    expect(centre(theme)).toBeCloseTo(centre(mark), 0);
    expect(centre(copy)).toBeCloseTo(centre(mark), 0);
    expect(copy.x + copy.width).toBeLessThanOrEqual(theme.x);
    expect(theme.x + theme.width).toBeLessThanOrEqual(width);
    if (width === 1280) expect(centre(progress)).toBeCloseTo(centre(mark), 0);
    else expect(progress.y).toBeGreaterThanOrEqual(theme.y + theme.height);
    expect((await snapshot(page)).times[1] - since).toBe(2000);
    await expect(ring(page)).toBeVisible();
    await expect(ring(page)).toHaveAttribute('aria-hidden', 'true');
    expect(await ring(page).boundingBox()).toMatchObject({ width: 14, height: 14 });
    const arc = ring(page).locator('circle').last();
    await expect(arc).toHaveAttribute('pathLength', String(total));
    await expect(arc).toHaveAttribute('stroke-dasharray', `1200 ${total}`);
    // One line, not cut off.
    expect(await header(page).evaluate((e) => e.parentElement!.scrollWidth)).toBeLessThanOrEqual(
      await header(page).evaluate((e) => e.parentElement!.clientWidth),
    );
    await expect(announced(page)).toHaveText('Reading sessions');
    api.change({ checked: 1800 });
    await advanceTime(page, 1000);
    await expect(header(page)).toHaveText('Reading sessions: 1,800 of 2,861', { timeout: 2000 });
    await expect(announced(page)).toHaveText('Reading sessions');
    await expect(arc).toHaveAttribute('stroke-dasharray', `1800 ${total}`);
    const loaded = api.reports.filter((r) => !r.choices).length;
    api.change({ checked: total });
    await advanceTime(page, 1000);
    await expect(header(page)).toHaveText(watching, { timeout: 2000 });
    await expect(ring(page)).toHaveCount(0);
    // The finished figures are loaded at once, and only once.
    await expect
      .poll(() => api.reports.filter((r) => !r.choices).length, { timeout: 1000 })
      .toBe(loaded + 1);
    await expect(announced(page)).toHaveText('');
    expect((await recorded(page)).places).toHaveLength(1);

    if (width === 1280) return;
    // The faster checks stop, leaving the usual one every five seconds.
    const count = api.checks.length;
    await advanceTime(page, 3000);
    expect(api.checks.length - count).toBeLessThanOrEqual(1);
    expect(api.reports.filter((r) => !r.choices).length).toBe(loaded + 1);

    // A new incomplete period waits again.
    await record(page);
    api.checks.length = 0;
    api.change({ checked: total - 1000 });
    await advanceTime(page, 3000);
    expect(api.lastCheck).toBe('loading');
    await onset(page);
    await expect(header(page)).toHaveText('Reading sessions: 1,861 of 2,861');
  });
}

test('sessions changed during reading follow the same rule', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const api = await setup(page);
  await stopClock(page);
  await open(page);
  await record(page);
  api.change({ changed: 300 });
  await advanceTime(page, 5000);
  await onset(page);
  await expect(header(page)).toHaveText('Sessions changed during reading: 300');
  await expect(announced(page)).toHaveText('Sessions changed during reading');
  await expect(ring(page)).toHaveCount(0);
  api.change({ changed: 0 });
  await advanceTime(page, 1000);
  await expect(header(page)).toHaveText(watching, { timeout: 2000 });
  expect((await recorded(page)).places).toHaveLength(1);
  await expect(home(page)).not.toContainText('during reading');
});

test('a long scan does not reload the figures more often', async ({ page }) => {
  const api = await setup(page, { checked: 1 });
  await stopClock(page);
  await open(page);
  await record(page);
  await onset(page);
  await expect(header(page)).toHaveText('Reading sessions: 1 of 2,861');
  api.server.scanning = true;
  const loaded = api.reports.filter((r) => !r.choices).length;
  const checked = api.checks.length;
  await advanceTime(page, 10_500);
  // Checked every second, but reloaded only every five.
  expect(api.checks.length - checked).toBeGreaterThanOrEqual(9);
  expect(api.reports.filter((r) => !r.choices).length - loaded).toBeLessThanOrEqual(3);
});

for (const width of [390, 1280])
  test(`the first load does not move the page at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const api = await setup(page);
    // A quick load: no timer runs while the response is held.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(1000);
    api.hold();
    await page.goto('/#/home');
    await expect(header(page)).toHaveText('Loading statistics…');
    await expect(announced(page)).toHaveText('Loading statistics…');
    await expect(ring(page)).toHaveCount(0);
    await record(page);
    api.respond();
    await expect(page.getByText('1 matching session')).toBeVisible();
    await expect(header(page)).toHaveText(watching);
    const { texts, places } = await recorded(page);
    expect(texts).toEqual(['Loading statistics…', watching]);
    expect(places).toHaveLength(1);
  });

test('one session being written to is never mentioned', async ({ page }) => {
  const api = await setup(page);
  await page.clock.install();
  await open(page);
  await record(page);
  api.change({ checked: total - 1 });
  for (let second = 0; second < 30; second++) await page.clock.runFor(1000);
  await expect
    .poll(() => api.checks.filter((status) => status === 'loading').length)
    .toBeGreaterThan(3);
  // The test clock can outrun a reload, so "Loading statistics…" may appear here.
  const { texts } = await snapshot(page);
  expect(texts.filter((text) => /sessions/i.test(text))).toEqual([]);
});

test('a first scan of a small catalogue is shown', async ({ page }) => {
  const api = await setup(page, { total: 5, checked: 0 });
  await page.goto('/#/home');
  await expect(header(page)).toHaveText('Reading sessions: 0 of 5');
  // One left is not worth mentioning, although it is more than a tenth of five.
  api.change({ checked: 4 });
  await expect(header(page)).toHaveText(watching);
});

test('one session being written to is not mentioned in a small catalogue', async ({ page }) => {
  const api = await setup(page, { total: 9, checked: 8 });
  await stopClock(page);
  await open(page);
  await record(page);
  await advanceTime(page, 6500);
  expect(api.checks).toEqual(['loading']);
  expect((await snapshot(page)).texts).toEqual([watching]);
});

test('the message goes once only a few sessions are left', async ({ page }) => {
  const api = await setup(page, { checked: total - 1000 });
  await stopClock(page);
  await open(page);
  await record(page);
  await onset(page);
  await expect(header(page)).toHaveText('Reading sessions: 1,861 of 2,861');
  api.change({ checked: total - 11 });
  await advanceTime(page, 1000);
  await expect(header(page)).toHaveText('Reading sessions: 2,850 of 2,861');
  api.change({ checked: total - 10 });
  await advanceTime(page, 1000);
  await expect(header(page)).toHaveText(watching);
  // Few changed sessions are not worth mentioning either.
  api.change({ checked: total, changed: 10 });
  await record(page);
  await advanceTime(page, 8000);
  expect((await snapshot(page)).texts).toEqual([watching]);
  await expect(header(page)).toHaveText(watching);
});

test('an incomplete session list is said once checked, without frequent checks', async ({
  page,
}) => {
  const api = await setup(page, { catalogComplete: false, total: 0 });
  await stopClock(page);
  await open(page);
  await record(page);
  await onset(page);
  await expect(header(page)).toHaveText('Session list incomplete');
  await expect(announced(page)).toHaveText('Session list incomplete');
  await expect(ring(page)).toHaveCount(0);
  const count = api.checks.length;
  await advanceTime(page, 3000);
  expect(api.checks.length - count).toBeLessThanOrEqual(1);
});

test('opening a session removes the reading ring', async ({ page }) => {
  await setup(page, { checked: 737 });
  await stopClock(page);
  await open(page);
  await record(page);
  await onset(page);
  await expect(ring(page)).toBeVisible();
  await page.evaluate(() => (location.hash = '#/session/browser-smoke'));
  await expect(page.locator('nav [aria-current="page"]')).toHaveText('Session');
  await expect(ring(page)).toHaveCount(0);
});

test('the message never hides a live update warning', async ({ page }) => {
  const api = await setup(page, { checked: 1 });
  await page.addInitScript(() => {
    const Base = window.EventSource;
    window.EventSource = class extends Base {
      constructor(url: string | URL) {
        super(url);
        window.addEventListener('mockLiveError', () => this.onerror?.(new Event('error')));
      }
    };
  });
  await page.goto('/#/home');
  await expect(header(page)).toHaveText('Reading sessions: 1 of 2,861');
  await page.evaluate(() => window.dispatchEvent(new Event('mockLiveError')));
  await expect(header(page)).toHaveText('Reconnecting for live updates');
  await expect(ring(page)).toHaveCount(0);
  expect(api.checks.length).toBeGreaterThan(0);
});
