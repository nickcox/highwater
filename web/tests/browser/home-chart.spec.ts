import { test, expect, type Locator, type Page, type Route } from '@playwright/test';
import { advanceTime, stopClock } from './home-clock';
import { mockApi } from './mock-api';
import { catalogueResponse, report, row } from '../../src/lib/testing/home';
import type { Figures, Report, StatisticsRequest } from '../../src/lib/api/statistics';

const dayMs = 86_400_000;
const iso = (day: number) =>
  new Date(Date.UTC(2026, 2, 31) + day * dayMs).toISOString().slice(0, 10);
const names = ['Atlas', 'Paper', 'Relay', 'Forge', 'Orchard'];

function figures(cost: number | null, calls = 1, prompts = 1): Figures {
  const base = report().figures;
  return {
    ...base,
    active: calls ? 1 : 0,
    prompts,
    cost,
    tokens: cost === null ? null : cost * 1000,
    perPrompt: cost === null || !prompts ? null : cost / prompts,
    cacheShare: cost === null ? null : 0.5,
    details: { ...base.details, calls, bounds: cost === null ? null : [cost, cost] },
  };
}
const none = () => figures(null, 0, 0);

/** Days repeat an ordinary value, then one each of no activity, measured zero and unknown. */
function day(i: number): Figures {
  if (i % 10 === 3) return none();
  if (i % 10 === 5) return figures(0);
  if (i % 10 === 7) return figures(null);
  return figures(1 + (i % 7));
}

interface Options {
  days?: number;
  /** Days by which the range has moved on. */
  from?: number;
  groups?: number;
  /** The whole range has more coverage lines and sessions than one interval. */
  uneven?: boolean;
}
function publication(body: StatisticsRequest, revision: string, options: Options) {
  const { days = 90, from: first = 0, groups = 12 } = options;
  const r = report(body, revision);
  const size = body.grain === 'week' ? 7 : 1;
  const total = Math.ceil(days / size);
  const offset = body.chart?.offset ?? 0;
  const length = Math.max(0, Math.min(body.chart?.limit ?? 50, total - offset));
  r.range = { start: iso(first), end: iso(first + days - 1) };
  const chosen = body.interval ? { start: body.interval, end: body.interval } : r.range;
  r.selected = chosen;
  r.chart = {
    total,
    series: [...names.map((name, i) => ({ name, ref: `g${i}` })), { other: true }],
    items: Array.from({ length }, (_, j) => {
      const i = offset + j;
      const all = day(i);
      return {
        interval: {
          start: iso(first + i * size),
          end: iso(first + Math.min(days - 1, i * size + size - 1)),
        },
        figures: all,
        groups: Array.from({ length: 6 }, (_, g) => {
          if (all.cost === null) return g ? none() : all;
          if (g === 1) return none();
          if (g === 2) return figures(0);
          if (g === 3) return figures(null);
          return figures(all.cost / 3);
        }),
      };
    }),
  };
  // Inside one interval, a group that is part of Other ranks first.
  const rows = Array.from({ length: groups }, (_, i) => ({
    group: { ref: `g${i}`, name: names[i] ?? (i === groups - 1 ? null : `Group ${i}`) },
    figures: figures(groups - i),
  }));
  if (body.interval) rows.unshift({ ...rows.splice(7, 1)[0], figures: figures(groups + 1) });
  const kept = body.project ? rows.filter((row) => row.group.ref === body.project) : rows;
  const from = body.groups?.offset ?? 0;
  r.groups = { total: kept.length, items: kept.slice(from, from + (body.groups?.limit ?? 50)) };
  r.figures = figures(40, 12, 4);
  if (options.uneven && !body.interval) {
    r.figures.missing = { calls: 1, prompts: 1 };
    Object.assign(r.figures.details, {
      combinedEntries: 1,
      failedPlaceholders: 1,
      free: 1,
      missingTime: 1,
      missingUsage: 1,
      noPrice: 1,
    });
    r.sessions = {
      total: 20,
      matches: 20,
      items: Array.from({ length: 20 }, (_, i) => row(`s${i}`, `Session ${i}`)),
    };
  }
  return r;
}

async function setup(page: Page, options: Options = {}) {
  await mockApi(page);
  const state = { revision: 1, posts: [] as StatisticsRequest[], hold: undefined as unknown };
  let release = () => {};
  await page.route('**/api/statistics', async (route) => {
    const body: StatisticsRequest = route.request().postDataJSON();
    state.posts.push(body);
    const r = publication(body, `r${state.revision}`, options);
    if (!body.statusOnly && state.hold) await state.hold;
    await reply(route, r);
  });
  return {
    posts: state.posts,
    state,
    delay() {
      state.hold = new Promise<void>((resolve) => (release = resolve));
    },
    respond() {
      state.hold = undefined;
      release();
    },
  };
}

function reply(route: Route, r: Report) {
  const { sessions, chart, options, groups, figures, undated, selected, range, ...status } = r;
  return route.fulfill({ json: route.request().postDataJSON().statusOnly ? status : r });
}

const chart = (page: Page) => page.getByRole('region', { name: /^(Cost|Tokens|Cache-read)/ });
const cells = (page: Page) => chart(page).locator('[data-interval]');
const cell = (page: Page, i: number) => chart(page).locator(`[data-interval="${iso(i)}"]`);
const tooltip = (page: Page) => page.getByRole('tooltip');
const breakdown = (page: Page) => page.getByRole('region', { name: 'Breakdown' });
const rows = (page: Page) => breakdown(page).locator('button[data-ref]');
const scroller = (page: Page) => chart(page).locator('.scroller');
const widen = (page: Page) =>
  chart(page).getByRole('button', { name: 'Widen intervals and scroll' });
const fit = (page: Page) => chart(page).getByRole('button', { name: 'Fit to width' });
const width = async (target: Locator) => (await target.boundingBox())!.width;
const sizes = (page: Page) =>
  scroller(page).evaluate((e) => ({
    left: e.scrollLeft,
    room: e.clientWidth,
    content: e.scrollWidth,
  }));

async function open(page: Page, hash = '') {
  await page.goto(`/#/home${hash}`);
  await expect(cells(page).first()).toBeVisible();
  await expect(rows(page).first()).toBeVisible();
}

async function withinViewport(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  const view = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(view.width);
  expect(box.y + box.height).toBeLessThanOrEqual(view.height);
}

const sample = [0, 1, 3, 5, 7, 20, 30, 31, 43, 44, 45, 46, 47, 61, 62, 88, 89];

async function inspectWidened(page: Page, touch: boolean) {
  async function inspect(i: number) {
    const day = cell(page, i);
    if (touch) {
      await day.tap();
      await expect(day).toHaveAttribute('aria-pressed', 'true');
    } else {
      await day.hover();
      await expect(day).toHaveAttribute('aria-describedby', /.+/);
    }
    await expect(tooltip(page)).toBeVisible();
    await withinViewport(page, tooltip(page));
  }
  for (const i of sample) {
    await inspect(i);
    if (i !== 31) continue;
    const tipWidth = await width(tooltip(page));
    const positions = await scroller(page).evaluate((el, tipWidth) => {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) * 0.7;
      const box = el.closest('.timeline')!.getBoundingClientRect();
      const visible = Array.from(el.querySelectorAll('[data-interval]'), (day, index) => {
        const rect = day.getBoundingClientRect();
        return { index, x: rect.left + rect.width / 2 - box.left, rect };
      }).filter(({ rect }) => rect.left >= box.left && rect.right <= box.right);
      const middle = box.width / 2;
      const limit = tipWidth + 12;
      const indices = new Set<number>();
      for (const boundary of [middle, ...(limit > middle ? [box.width - limit, limit] : [])]) {
        const right = visible.findIndex((day) => day.x > boundary);
        if (right > 0) {
          indices.add(visible[right - 1].index);
          indices.add(visible[right].index);
        }
      }
      return { indices: [...indices], stacked: limit > middle };
    }, tipWidth);
    expect(positions.indices.length).toBeGreaterThanOrEqual(2);
    for (const index of positions.indices.slice(1)) await inspect(index);
    if (page.viewportSize()!.width === 390) {
      expect(positions.stacked).toBe(true);
      const centre = cell(page, positions.indices[0]);
      for (const above of [true, false]) {
        // A tap's response restores the chart position. Let it finish before scrolling.
        if (touch) await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
        await centre.evaluate(
          (el, above) => window.scrollBy(0, el.getBoundingClientRect().top - (above ? 300 : 10)),
          above,
        );
        if (above || !touch) await inspect(positions.indices[0]);
        await expect
          .poll(async () => {
            const box = (await centre.boundingBox())!;
            const tip = (await tooltip(page).boundingBox())!;
            return above ? tip.y + tip.height <= box.y : tip.y >= box.y + box.height;
          })
          .toBe(true);
        await withinViewport(page, tooltip(page));
      }
    } else await inspect(positions.indices[0]);
  }
}

for (const width of [390, 1280]) {
  test(`all 90 days are reachable by keyboard with sampled pointer checks at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const api = await setup(page);
    await open(page);
    const dates = Array.from({ length: 90 }, (_, i) => iso(i));
    expect(
      await cells(page).evaluateAll((days) => ({
        dates: days.map((day) => day.getAttribute('data-interval')),
        stops: days.filter((day) => day.getAttribute('tabindex') === '0').length,
      })),
    ).toEqual({ dates, stops: 1 });

    const zoom = chart(page).getByRole('button', { name: 'Widen intervals and scroll' });
    await chart(page).getByRole('button', { name: 'Monthly' }).focus();
    await page.keyboard.press('Tab');
    await expect(cell(page, 89)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(chart(page).locator(':focus')).toHaveCount(0);
    await page.keyboard.press('Shift+Tab');
    const focused = await page.evaluateHandle(() => {
      const dates: string[] = [];
      document.addEventListener('focusin', (event) => {
        const date = (event.target as HTMLElement).dataset.interval;
        if (date) dates.push(date);
      });
      return dates;
    });
    await page.keyboard.press('Home');
    const posts = api.posts.length;
    for (let i = 0; i < 90; i++) {
      if (sample.includes(i)) {
        await expect(cell(page, i)).toBeFocused();
        await expect(tooltip(page)).toBeVisible();
        await withinViewport(page, tooltip(page));
      }
      await page.keyboard.press('ArrowRight');
    }
    expect(await focused.jsonValue()).toEqual(dates);
    await expect(cell(page, 89)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 88)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cell(page, 0)).toBeFocused();
    await page.keyboard.press('End');
    await expect(cell(page, 89)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(tooltip(page)).toHaveCount(0);

    await zoom.click();
    await expect(chart(page).getByRole('button', { name: 'Fit to width' })).toBeFocused();
    await inspectWidened(page, false);
    await page.mouse.move(0, 0);
    await expect(tooltip(page)).toHaveCount(0);
    // Inspecting never selects or asks the server for anything.
    expect(api.posts.slice(posts).filter((p) => !p.statusOnly)).toEqual([]);
    await expect(page).not.toHaveURL(/interval=/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

  test.describe(`touch at ${width}`, () => {
    test.use({ hasTouch: true, viewport: { width, height: 800 } });
    test(`sampled days on the 90-day chart can be tapped`, async ({ page }) => {
      test.slow();
      await setup(page);
      await open(page);
      await chart(page).getByRole('button', { name: 'Widen intervals and scroll' }).tap();
      await inspectWidened(page, true);
      await cell(page, 89).tap();
      await expect(cell(page, 89)).toHaveAttribute('aria-pressed', 'false');
      await page.getByRole('heading', { name: /^Breakdown/ }).tap();
      await expect(tooltip(page)).toHaveCount(0);
    });
  });

  test(`longer ranges open on the latest page and keep focus at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const api = await setup(page, { days: 300 });
    await open(page);
    await expect(chart(page)).toContainText('173–300 of 300 days');
    await expect(cells(page)).toHaveCount(128);
    await cell(page, 172).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 171)).toBeFocused();
    await expect(chart(page)).toContainText('45–172 of 300 days');
    await page.keyboard.press('ArrowRight');
    await expect(cell(page, 172)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cell(page, 0)).toBeFocused();
    await page.keyboard.press('End');
    await expect(cell(page, 299)).toBeFocused();

    const earlier = chart(page).getByRole('button', { name: 'Earlier days' });
    const later = chart(page).getByRole('button', { name: 'Later days' });
    await earlier.focus();
    for (const label of ['45–172', '1–128']) {
      await page.keyboard.press('Enter');
      await expect(chart(page)).toContainText(`${label} of 300 days`);
      await expect(earlier).toBeFocused();
    }
    await expect(earlier).toHaveAttribute('aria-disabled', 'true');
    await later.focus();
    for (const label of ['45–172', '173–300']) {
      await page.keyboard.press('Enter');
      await expect(chart(page)).toContainText(`${label} of 300 days`);
      await expect(later).toBeFocused();
    }
    await expect(later).toHaveAttribute('aria-disabled', 'true');
    await earlier.click();
    await expect(chart(page)).toContainText('45–172');
    await earlier.click();
    await expect(cell(page, 0)).toBeVisible();

    // Pressing Left before the next page arrives keeps focus on the current one.
    await cell(page, 127).focus();
    api.delay();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(cell(page, 126)).toBeFocused();
    const before = api.posts.length;
    api.respond();
    await expect.poll(() => api.posts.slice(before).some((p) => p.chart?.offset === 0)).toBe(true);
    await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
    await expect(cell(page, 126)).toBeFocused();
    await expect(chart(page)).toContainText('1–128 of 300 days');
  });

  if (width === 390)
    for (const action of ['ArrowLeft', 'Earlier'] as const)
      test(`${action} on the old chart does not choose the new chart's page at ${width}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        const api = await setup(page, { days: 300 });
        await open(page);
        await expect(cell(page, 172)).toBeVisible();
        api.delay();
        await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption('p7k2');
        await expect(chart(page)).toHaveAttribute('aria-busy', 'true');
        if (action === 'ArrowLeft') {
          await cell(page, 172).focus();
          await page.keyboard.press(action);
        } else await chart(page).getByRole('button', { name: 'Earlier days' }).click();
        api.respond();
        await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
        await expect(chart(page)).toContainText('173–300 of 300 days');
        await expect(cell(page, 299)).toBeVisible();
      });

  test(`a 130-day range opens full and both ends are reachable at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await setup(page, { days: 130 });
    await open(page);
    await expect(cells(page)).toHaveCount(128);
    await expect(cells(page).last()).toHaveAttribute('data-interval', iso(129));
    await expect(chart(page)).toContainText('3–130 of 130 days');
    await chart(page).getByRole('button', { name: 'Earlier days' }).click();
    await expect(chart(page)).toContainText('1–128 of 130 days');
    await expect(cells(page).first()).toHaveAttribute('data-interval', iso(0));
    await chart(page).getByRole('button', { name: 'Later days' }).click();
    await expect(chart(page)).toContainText('3–130 of 130 days');

    await cell(page, 2).focus();
    for (const i of [1, 0]) {
      await page.keyboard.press('ArrowLeft');
      await expect(cell(page, i)).toBeFocused();
    }
    await expect(chart(page)).toContainText('1–128 of 130 days');
    await cell(page, 127).focus();
    for (const i of [128, 129]) {
      await page.keyboard.press('ArrowRight');
      await expect(cell(page, i)).toBeFocused();
    }
    await expect(chart(page)).toContainText('3–130 of 130 days');
  });

  if (width === 390) {
    test(`a page follows a total that grows or shrinks at ${width}`, async ({ page }) => {
      await page.clock.install();
      await page.setViewportSize({ width, height: 800 });
      const options = { days: 300 };
      const api = await setup(page, options);
      await open(page);
      const change = async (days: number) => {
        options.days = days;
        api.state.revision++;
        await page.clock.fastForward(5001);
      };
      await cell(page, 250).focus();
      for (const [days, label] of [
        [301, '174–301'],
        [299, '172–299'],
      ] as const) {
        await change(days);
        await expect(chart(page)).toContainText(`${label} of ${days} days`);
        await expect(cell(page, 250)).toBeFocused();
      }
      await chart(page).getByRole('button', { name: 'Earlier days' }).click();
      await expect(chart(page)).toContainText('44–171 of 299 days');
      await change(300);
      await expect(chart(page)).toContainText('45–172 of 300 days');
      await chart(page).getByRole('button', { name: 'Earlier days' }).click();
      await change(301);
      await expect(chart(page)).toContainText('1–128 of 301 days');
    });

    test(`an unchosen page stays the latest as the range grows at ${width}`, async ({ page }) => {
      await page.clock.install();
      await page.setViewportSize({ width, height: 800 });
      for (const [from, to, label] of [
        [128, 129, '2–129'],
        [90, 300, '173–300'],
      ] as const) {
        const options = { days: from as number };
        const api = await setup(page, options);
        await open(page);
        await expect(cells(page)).toHaveCount(from);
        options.days = to;
        api.state.revision++;
        await page.clock.fastForward(5001);
        await expect(chart(page)).toContainText(`${label} of ${to} days`);
        await expect(cells(page).last()).toHaveAttribute('data-interval', iso(to - 1));
        await page.unrouteAll({ behavior: 'wait' });
        await page.goto('about:blank');
      }
    });

    for (const choice of ['Later', 'End'] as const)
      test(`the latest page chosen by ${choice} keeps up at ${width}`, async ({ page }) => {
        await page.clock.install();
        await page.setViewportSize({ width, height: 800 });
        const options = { days: 300 };
        const api = await setup(page, options);
        await open(page);
        await chart(page).getByRole('button', { name: 'Earlier days' }).click();
        await expect(cell(page, 44)).toBeVisible();
        if (choice === 'Later')
          await chart(page).getByRole('button', { name: 'Later days' }).click();
        else {
          await cell(page, 44).focus();
          await page.keyboard.press('End');
        }
        await expect(cell(page, 299)).toBeVisible();
        options.days = 500;
        api.state.revision++;
        await page.clock.fastForward(5001);
        await expect(chart(page)).toContainText('373–500 of 500 days');
      });

    for (const [name, from, to, choice, label] of [
      ['an unchosen page', 128, 129, undefined, '2–129'],
      ['the chosen latest page', 300, 500, 'Later', '373–500'],
      ['a chosen earlier page', 300, 301, 'Earlier', '46–173'],
    ] as const)
      test(`Back after the range grows shows ${name} at ${width}`, async ({ page }) => {
        await page.clock.install();
        await page.setViewportSize({ width, height: 800 });
        const options = { days: from as number };
        const api = await setup(page, options);
        await open(page);
        const earlier = chart(page).getByRole('button', { name: 'Earlier days' });
        if (choice) await earlier.click();
        if (choice) await expect(cell(page, 44)).toBeVisible();
        // The session is opened before the chosen page arrives.
        if (choice === 'Later') {
          api.delay();
          await chart(page).getByRole('button', { name: 'Later days' }).click();
        }
        await page.getByRole('button', { name: 'Synthetic session' }).click();
        await expect(page).toHaveURL(/#\/session\//);
        api.respond();
        options.days = to;
        api.state.revision++;
        await page.clock.fastForward(5001);
        await page.goBack();
        await expect(chart(page)).toContainText(`${label} of ${to} days`);
      });

    test(`retrying a failed page does not choose it at ${width}`, async ({ page }) => {
      await page.clock.install();
      await page.setViewportSize({ width, height: 800 });
      const options = { days: 300 };
      const api = await setup(page, options);
      let stale = true;
      await page.route('**/api/statistics', (route) => {
        if (!stale || route.request().postDataJSON().chart?.offset !== 44) return route.fallback();
        stale = false;
        return route.fulfill({ status: 409, json: { error: 'staleRevision' } });
      });
      await open(page, `?interval=${iso(130)}`);
      await chart(page).getByRole('button', { name: 'Retry chart page' }).click();
      await expect(chart(page)).toContainText('45–172 of 300 days');
      options.days = 500;
      api.state.revision++;
      await page.clock.fastForward(5001);
      // The default page for the linked day, not the page next to the one retried.
      await expect(chart(page)).toContainText('117–244 of 500 days');
    });

    test(`selecting and clearing keep a linked interval's page at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await setup(page, { days: 300 });
      await open(page, `?interval=${iso(130)}`);
      const chip = chart(page).getByRole('button', { name: /^Clear interval/ });
      await expect(chart(page)).toContainText('45–172 of 300 days');
      await chip.click();
      await expect(chip).toHaveCount(0);
      await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
      await expect(chart(page)).toContainText('45–172 of 300 days');

      await open(page, `?interval=${iso(130)}&metric=tokens`);
      await cell(page, 130).click();
      await expect(page).not.toHaveURL(/interval=/);
      await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
      await expect(chart(page)).toContainText('45–172 of 300 days');
    });

    test(`reloads, links and new ranges open the right page at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await setup(page, { days: 300 });
      // A copied link to an interval on the middle page.
      await open(page, `?interval=${iso(130)}`);
      await expect(chart(page)).toContainText('45–172 of 300 days');
      await expect(cell(page, 130)).toHaveAttribute('aria-pressed', 'true');
      await page.reload();
      await expect(cell(page, 130)).toHaveAttribute('aria-pressed', 'true');

      // Back restores the page the user was on, a reload does not.
      await chart(page).getByRole('button', { name: 'Earlier days' }).click();
      await expect(cell(page, 0)).toBeVisible();
      await page.getByRole('button', { name: 'Synthetic session' }).click();
      await expect(page).toHaveURL(/#\/session\//);
      await page.goBack();
      await expect(cell(page, 0)).toBeVisible();
      await page.reload();
      await expect(cell(page, 130)).toBeVisible();

      await page.getByRole('button', { name: '30 days' }).click();
      await expect(chart(page)).toContainText('173–300 of 300 days');
      await chart(page).getByRole('button', { name: 'Earlier days' }).click();
      await expect(cell(page, 128)).toBeVisible();
      await page.getByLabel('Group by').selectOption('model');
      await expect(page).toHaveURL(/groupBy=model/);
      await expect(chart(page).getByRole('heading')).toHaveText('Cost by model');
      await expect(chart(page)).toContainText('45–172 of 300 days');
      await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption('p7k2');
      await expect(chart(page)).toContainText('173–300 of 300 days');
    });
  }
  test(`a refresh keeps a later page, its busy state and unit at ${width}`, async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height: 800 });
    const api = await setup(page, { days: 300 });
    await open(page);
    await cell(page, 260).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tooltip(page)).toBeVisible();
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/statistics', async (route) => {
      if (route.request().postDataJSON().chart?.offset === 172) await held;
      await route.fallback();
    });
    api.state.revision = 2;
    await page.clock.fastForward(5001);
    // The chart page and figures now arrive in the same request.
    await expect(chart(page)).toHaveAttribute('aria-busy', 'true');
    await expect(breakdown(page)).toHaveAttribute('aria-busy', 'true');
    release();
    await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
    await expect(cell(page, 261)).toBeFocused();
    await expect(tooltip(page)).toBeVisible();

    api.delay();
    await page.getByRole('button', { name: 'Weekly' }).click();
    await expect(chart(page)).toContainText('173–300 of 300 days');
    api.respond();
    await expect(cells(page)).toHaveCount(43);
  });

  if (width === 390)
    test(`a page that stays stale is not requested without limit at ${width}`, async ({ page }) => {
      await stopClock(page);
      await page.setViewportSize({ width, height: 800 });
      const options = { days: 128 };
      const api = await setup(page, options);
      await open(page);
      await expect(cell(page, 127)).toBeVisible();
      options.days = 300;
      let stale = 0;
      await page.route('**/api/statistics', (route) => {
        if (route.request().postDataJSON().chart?.offset !== 172) return route.fallback();
        stale++;
        return route.fulfill({ status: 409, json: { error: 'staleRevision' } });
      });
      api.state.revision = 2;
      await advanceTime(page, 5000);
      await expect(cell(page, 0)).toBeVisible();
      await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
      await advanceTime(page, 500);
      expect(stale).toBe(1);
      // A user's own request still reloads once and tries again.
      await chart(page).getByRole('button', { name: 'Retry chart page' }).click();
      await expect.poll(() => stale).toBe(2);
      await expect(cell(page, 0)).toBeVisible();
      await advanceTime(page, 500);
      expect(stale).toBe(3);
    });

  test(`added space above the chart is removed at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 400 });
    const api = await setup(page, { uneven: true });
    // Without polls, only the selection and the user's scrolling can remove the space.
    await page.route('**/api/statistics', (route) =>
      route.request().postDataJSON().statusOnly ? undefined : route.fallback(),
    );
    await open(page);
    const coverage = page.locator('summary').filter({ hasText: 'Coverage & dates' });
    const margin = () =>
      chart(page).evaluate((e) => parseFloat(e.parentElement!.style.marginTop) || 0);
    const top = () => chart(page).evaluate((e) => e.getBoundingClientRect().top);
    const scrolled = () => page.evaluate(() => scrollY);
    const select = async (i: number) => {
      await cell(page, i).dispatchEvent('click');
      await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
    };

    // Clicking must not scroll the page, so dispatch the click.
    await coverage.dispatchEvent('click');
    await select(40);
    await expect.poll(margin).toBeGreaterThan(20);
    await coverage.dispatchEvent('click');
    await expect.poll(margin).toBe(0);

    await select(40);
    await coverage.dispatchEvent('click');
    await select(40);
    await expect.poll(margin).toBeGreaterThan(20);
    const added = await margin();
    await page.evaluate((y) => scrollTo(0, y), added - 10);
    await expect.poll(scrolled).toBeGreaterThan(0);
    expect(await margin()).toBe(added);
    const before = await top();
    await page.mouse.wheel(0, 30);
    await expect.poll(margin).toBe(0);
    await expect.poll(async () => Math.abs((await top()) - (before - 30))).toBeLessThan(1.5);

    // Scrolling past the space while the next selection loads removes it when that finishes.
    await select(40);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(scrolled).toBe(0);
    await select(40);
    await expect.poll(margin).toBeGreaterThan(20);
    api.delay();
    await cell(page, 41).dispatchEvent('click');
    await expect(breakdown(page)).toHaveAttribute('aria-busy', 'true');
    await page.mouse.wheel(0, (await margin()) + 40);
    await expect.poll(scrolled).toBeGreaterThan(await margin());
    expect(await margin()).toBeGreaterThan(0);
    api.respond();
    await expect.poll(margin).toBe(0);
  });

  for (const input of ['wheel', 'ArrowDown', 'Space'] as const)
    test(`scrolling by ${input} during a selection is kept at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      const api = await setup(page, { uneven: true });
      await open(page);
      await page.locator('summary').filter({ hasText: 'Coverage & dates' }).click();
      const y = await cell(page, 40).evaluate(
        (element) => element.getBoundingClientRect().top + scrollY - 250,
      );
      await page.evaluate((y) => scrollTo(0, y), y);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
      const top = () => chart(page).evaluate((e) => e.getBoundingClientRect().top);
      const start = await top();
      api.delay();
      await cell(page, 40).dispatchEvent('click');
      await expect(breakdown(page)).toHaveAttribute('aria-busy', 'true');
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      if (input === 'wheel') await page.mouse.wheel(0, 120);
      else await page.keyboard.press(input);
      await expect.poll(top).toBeLessThan(start - 20);
      // Keys scroll smoothly, so wait for the page to stop before the response arrives.
      let last: number | undefined;
      await expect
        .poll(
          async () => {
            const previous = last;
            last = await top();
            return last === previous;
          },
          { intervals: [150] },
        )
        .toBe(true);
      api.respond();
      await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
      expect(await top()).toBeLessThan(start - 20);
    });

  test(`selection by keyboard and pointer keeps the chart at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const api = await setup(page);
    await open(page);
    const target = cell(page, 40);
    await target.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/interval=2026-05-10/);
    await expect(target).toHaveAttribute('aria-pressed', 'true');
    await expect(target).toBeFocused();
    await expect(cells(page)).toHaveCount(90);
    expect(api.posts.filter((p) => !p.statusOnly && p.interval).slice(-1)[0]).toMatchObject({
      interval: '2026-05-10',
      chart: { limit: 0 },
    });
    await expect(rows(page).first()).toContainText('Group 7');
    await expect(chart(page).getByRole('list')).toContainText('Atlas');
    await page.keyboard.press('Space');
    await expect(page).not.toHaveURL(/interval=/);
    await expect(target).toBeFocused();
    await page.keyboard.press('Space');
    await expect(target).toHaveAttribute('aria-pressed', 'true');

    // Metric and grouping keep the selection. Each way of clearing it removes the chip.
    const chip = chart(page).getByRole('button', { name: 'Clear interval: 10 May 2026' });
    await page.getByRole('button', { name: /^Tokens/ }).click();
    await page.getByLabel('Group by').selectOption('model');
    await expect(page).toHaveURL(/interval=2026-05-10/);
    await expect(chip).toBeVisible();
    await chip.focus();
    await page.keyboard.press('Enter');
    await expect(chip).toHaveCount(0);
    await expect(target).toBeFocused();
    await target.click();
    await expect(chip).toBeVisible();
    await cell(page, 41).click();
    await expect(page).toHaveURL(/interval=2026-05-11/);
    await expect(target).toHaveAttribute('aria-pressed', 'false');
    await cell(page, 41).click();
    await expect(page).not.toHaveURL(/interval=/);
    await target.click();
    await page.getByRole('button', { name: '30 days' }).click();
    await expect(page).not.toHaveURL(/interval=/);
    await expect(chip).toHaveCount(0);
    await target.click();
    await page.getByRole('button', { name: 'Weekly' }).click();
    await expect(page).not.toHaveURL(/interval=/);
    await expect(cells(page)).toHaveCount(13);
    await cells(page).nth(1).click();
    await expect(
      chart(page).getByRole('button', { name: 'Clear interval: 7 Apr–13 Apr 2026' }),
    ).toBeVisible();
  });

  for (const scroll of ['top', 'scrolled'] as const)
    test(`a delayed selection does not move the chart, ${scroll} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const api = await setup(page, { uneven: true });
      await open(page);
      const coverage = page.locator('summary').filter({ hasText: 'Coverage & dates' });
      await coverage.click();
      await page.locator('summary').filter({ hasText: 'Undated activity' }).click();
      if (scroll === 'scrolled') {
        const y = await cell(page, 40).evaluate(
          (element) => element.getBoundingClientRect().top + scrollY - 250,
        );
        await page.evaluate((y) => scrollTo(0, y), y);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
      }
      const position = () => chart(page).evaluate((element) => element.getBoundingClientRect().top);
      const start = await position();
      // Scroll positions are whole pixels, so allow less than one.
      const moved = async () => Math.abs((await position()) - start);
      const height = () => coverage.locator('..').evaluate((element) => element.scrollHeight);
      const whole = await height();
      for (const click of [1, 2]) {
        api.delay();
        await cell(page, 40).dispatchEvent('click');
        await expect(breakdown(page)).toHaveAttribute('aria-busy', 'true');
        expect(await moved()).toBeLessThan(1);
        api.respond();
        await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
        await expect(rows(page).first()).toContainText(click === 1 ? 'Group 7' : 'Atlas');
        expect(await moved()).toBeLessThan(1);
        // The content above the chart did change height.
        if (click === 1) expect(await height()).toBeLessThan(whole);
        else expect(await height()).toBe(whole);
      }
    });
}

test('a ratio line breaks at intervals without a ratio', async ({ page }) => {
  await setup(page);
  await open(page, '?metric=costPerPrompt');
  await expect(chart(page).locator('.plot path')).toHaveAttribute(
    'd',
    /^M0\.5 [\d.]+L1\.5 [\d.]+L2\.5 [\d.]+M4\.5 [\d.]+L5\.5 [\d.]+L6\.5 [\d.]+M8\.5/,
  );
});

test('bar segments match the values, order and colours in the tooltip', async ({ page }) => {
  await setup(page);
  await open(page);
  await cell(page, 1).hover();
  const background = (e: Element) => getComputedStyle(e).backgroundColor;
  const swatches = [];
  for (const name of ['Atlas', 'Orchard', 'Other'])
    swatches.push(await tooltip(page).getByText(name).locator('i').evaluate(background));
  expect(new Set(swatches).size).toBe(3);
  const segments = cell(page, 1).locator('span');
  await expect(segments).toHaveCount(3);
  const plot = (await cell(page, 1).boundingBox())!.height;
  for (let i = 0; i < 3; i++) {
    expect(await segments.nth(i).evaluate(background)).toBe(swatches[i]);
    // Each of the three is a third of $2 on an $8 axis.
    const { height } = (await segments.nth(i).boundingBox())!;
    expect(height / plot).toBeCloseTo(2 / 3 / 8, 2);
  }
});

test('the legend shows the mark used for Unknown', async ({ page }) => {
  await setup(page);
  await open(page);
  const entry = chart(page).getByRole('listitem').filter({ hasText: 'Unknown' });
  await expect(entry).toHaveText('Unknown');
  await expect(entry.locator('span')).toHaveCount(1);
  await chart(page).getByRole('button', { name: 'Widen intervals and scroll' }).click();
  await expect(entry).toHaveText('? Unknown');
});

test('tooltips and marks distinguish zero, unknown and no activity', async ({ page }) => {
  await setup(page);
  await open(page);
  for (const [i, mark, text] of [
    [3, 'none', 'No activity'],
    [5, 'zero', '$0.00'],
    [7, 'unknown', 'Unknown'],
    [1, 'value', '$2.00'],
  ] as const) {
    await expect(cell(page, i)).toHaveAttribute('data-mark', mark);
    await cell(page, i).hover();
    await expect(tooltip(page)).toContainText(`Total${text}`);
  }
  // Groups with no activity are left out; zero and unknown groups keep their places.
  await expect(tooltip(page)).toContainText('Atlas$0.67');
  await expect(tooltip(page)).not.toContainText('Paper');
  await expect(tooltip(page)).toContainText('Relay$0.00');
  await expect(tooltip(page)).toContainText('ForgeUnknown');
  await expect(tooltip(page)).toContainText('Other$0.67');
  await expect(tooltip(page)).not.toContainText(/coverage|Partial|prompt data/i);
});

test('one unreadable session does not make empty days Unknown', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) => {
    const r = publication(route.request().postDataJSON(), 'r1', {});
    for (const item of r.chart.items) item.figures.missing = { calls: 1, prompts: 0 };
    if (route.request().postDataJSON().interval) {
      r.figures = { ...none(), missing: { calls: 1, prompts: 0 } };
    }
    return reply(route, r);
  });
  await open(page);
  await expect(cell(page, 3)).toHaveAttribute('aria-label', /No activity$/);
  await cell(page, 3).click();
  await expect(rows(page).first()).toBeVisible();
  await page.getByText('Breakdown details').click();
  await expect(breakdown(page).getByRole('heading', { name: /^Interval ·/ })).toBeVisible();
  await expect(breakdown(page).locator('dl').first()).toContainText('Cost per prompt No activity');
  await expect(breakdown(page).locator('details')).not.toContainText('Unknown');
});

test('Priced calls fits and aligns with the count at desktop and narrow widths', async ({
  page,
}) => {
  await setup(page);
  await open(page);
  const heading = breakdown(page)
    .locator('.row.columns')
    .getByText('Priced calls', { exact: true });
  const count = rows(page).first().locator(':scope > span').nth(2);
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(heading).toBeVisible();
    expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await heading.evaluate((el) => el.getBoundingClientRect().right)).toBeCloseTo(
      await count.evaluate((el) => el.getBoundingClientRect().right),
      0,
    );
  }
});

test('breakdown pages through every group and filters from a row', async ({ page }) => {
  const api = await setup(page, { groups: 60 });
  await open(page);
  await expect(rows(page)).toHaveCount(5);
  await expect(breakdown(page)).toContainText('1–5 of 60');
  await expect(rows(page).first()).toContainText('Atlas 1 sessions, 1 priced calls, $60.00');
  const next = breakdown(page).getByRole('button', { name: 'Next groups' });
  await next.focus();
  for (let start = 6; start <= 56; start += 5) {
    await page.keyboard.press('Enter');
    await expect(breakdown(page)).toContainText(`${start}–${start + 4} of 60`);
    await expect(next).toBeFocused();
  }
  await expect(rows(page).last()).toContainText('No project');
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  expect(api.posts.filter((p) => p.groups?.limit === 128).slice(-1)[0]).toMatchObject({
    groups: { offset: 0 },
  });
  const previous = breakdown(page).getByRole('button', { name: 'Previous groups' });
  await previous.focus();
  await page.keyboard.press('Enter');
  await expect(breakdown(page)).toContainText('51–55 of 60');
  await expect(previous).toBeFocused();

  const row = rows(page).filter({ hasText: 'Group 51' });
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/project=g51/);
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  await expect(rows(page)).toHaveCount(1);
  await expect(row).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).not.toHaveURL(/project=/);
  await expect(rows(page)).toHaveCount(5);
  await expect(breakdown(page).locator(':focus')).toHaveCount(1);
});

test('groups beyond the second server page are reachable', async ({ page }) => {
  const api = await setup(page, { groups: 140 });
  await open(page);
  const next = breakdown(page).getByRole('button', { name: 'Next groups' });
  for (let start = 6; start <= 136; start += 5) {
    await next.click();
    await expect(breakdown(page)).toContainText(`${start}–${start + 4} of 140`);
  }
  await expect(rows(page).first()).toContainText('Group 135');
  expect(api.posts.filter((p) => p.groups?.limit === 128).map((p) => p.groups!.offset)).toEqual([
    0, 125,
  ]);
});

test('group details and contribution labels', async ({ page }) => {
  await setup(page);
  await open(page, '?metric=costPerPrompt&groupBy=model');
  await expect(breakdown(page)).toContainText('Contributions');
  await expect(breakdown(page)).toContainText('Prompts');
  await cell(page, 1).hover();
  await expect(tooltip(page)).toContainText('Contributions');
  await expect(chart(page)).not.toContainText('not averages');
  await page.getByText('Breakdown details').click();
  await breakdown(page).getByLabel('Details for').selectOption('g2');
  await expect(breakdown(page).getByRole('heading', { name: /^Relay ·/ })).toBeVisible();
  await expect(breakdown(page)).toContainText('not averages');
  await expect(breakdown(page).locator('dl').first()).toContainText('Active sessions 1');
  await page.getByLabel('Group by').selectOption('provider');
  await expect(chart(page).getByRole('heading')).toHaveText('Cost per prompt over time');
  await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
  await expect(breakdown(page)).toContainText('Contributions');
  await cell(page, 1).hover();
  await expect(tooltip(page)).toContainText('Contributions');
});

// The server's values for the two Other examples in the design. None of them may be averaged
// or recombined here.
test('the design examples show the returned Other values and the Tuesday gap', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) => {
    const body: StatisticsRequest = route.request().postDataJSON();
    const r = report(body);
    const series = [
      ...Array.from({ length: 5 }, (_, i) => ({ ref: `g${i}`, name: `Model ${i}` })),
      { other: true as const },
    ];
    if (body.grain === 'week') {
      const share = body.metric === 'cacheShare';
      r.range = r.selected = { start: '2026-06-01', end: '2026-06-07' };
      r.chart = {
        total: 1,
        series,
        items: [
          {
            interval: r.range,
            figures: { ...figures(5.6), cacheShare: 0.75 },
            groups: series.map((_, i) =>
              i < 5 ? figures(1) : { ...figures(0.6), cacheShare: share ? 0.25 : null },
            ),
          },
        ],
      };
    } else if (body.group === 'model') {
      r.range = r.selected = { start: '2026-06-01', end: '2026-06-02' };
      r.chart = {
        total: 2,
        series: series.slice(0, 2),
        items: [figures(0.2, 1, 1), figures(0.4, 1, 0)].map((f, i) => {
          const date = `2026-06-0${i + 1}`;
          return { interval: { start: date, end: date }, figures: f, groups: [f, f] };
        }),
      };
    } else {
      r.chart.series = series;
      r.chart.items[0].groups = [1, 1, 1, 1, 1, 0.35].map((n) => figures(n));
      r.chart.items[0].figures = figures(0.8);
    }
    return reply(route, r);
  });
  const inspect = async (title: string) => {
    await expect(chart(page).getByRole('heading')).toHaveText(title);
    await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
    await chart(page).locator('[data-interval]').first().focus();
    await page.keyboard.press('Home');
  };

  await page.goto('/#/home?metric=costPerPrompt');
  await inspect('Cost per prompt over time');
  await expect(tooltip(page)).toContainText('Other$0.35');

  await page.goto('/#/home?granularity=weekly&metric=cacheReadShare&groupBy=model');
  await inspect('Cache-read share over time');
  await expect(tooltip(page)).toContainText('Overall75.0%');
  await expect(tooltip(page)).toContainText('Other25.0%');
  await page.getByRole('button', { name: /^Cost per prompt/ }).click();
  await inspect('Cost per prompt over time');
  await expect(tooltip(page)).toContainText('Overall$5.60');
  await expect(tooltip(page)).toContainText('Other$0.60');

  await page.goto('/#/home?groupBy=model&interval=2026-06-02');
  const bars = chart(page).locator('[data-interval]');
  await expect(bars).toHaveCount(2);
  await expect(bars.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(chart(page).locator('.plot path')).toHaveCount(0);
  await page.getByRole('button', { name: /^Cost per prompt/ }).click();
  await expect(chart(page).getByRole('heading')).toHaveText('Cost per prompt over time');
  await expect(bars.nth(0)).toHaveAttribute('data-mark', 'value');
  await expect(bars.nth(1)).toHaveAttribute('data-mark', 'none');
  await expect(bars.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(bars.nth(1).locator('span')).toHaveCount(0);
  await expect(chart(page).locator('.plot path')).toHaveAttribute('d', /^M0\.5 [\d.]+$/);
});

test('an automatic refresh keeps focus, the tooltip and the page position', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 390, height: 700 });
  const api = await setup(page);
  await open(page);
  await cell(page, 50).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tooltip(page)).toBeVisible();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  const top = () => chart(page).evaluate((element) => element.getBoundingClientRect().top);
  const start = await top();
  api.delay();
  api.state.revision = 2;
  await page.clock.fastForward(5001);
  await expect(chart(page)).toHaveAttribute('aria-busy', 'true');
  await expect(cell(page, 51)).toBeFocused();
  await expect(tooltip(page)).toBeVisible();
  expect(await top()).toBe(start);
  api.respond();
  await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
  await expect(cell(page, 51)).toBeFocused();
  await expect(tooltip(page)).toBeVisible();
  expect(await top()).toBe(start);

  const row = rows(page).nth(1);
  await row.focus();
  api.state.revision = 3;
  await page.clock.fastForward(5001);
  await expect.poll(() => api.posts.filter((p) => !p.statusOnly).length).toBeGreaterThan(2);
  await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
  await expect(row).toBeFocused();
});

for (const width of [390, 1280])
  test(`a refresh that moves focus to another day does not scroll at ${width}`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height: 600 });
    const options = { uneven: true, from: 0 };
    const api = await setup(page, options);
    await open(page);
    await cell(page, 0).focus();
    await page.mouse.wheel(0, 900);
    const scrolled = () => page.evaluate(() => scrollY);
    await expect
      .poll(() => cell(page, 0).evaluate((e) => e.getBoundingClientRect().bottom))
      .toBeLessThan(0);
    // Wait for the wheel to stop.
    let y = -1;
    await expect.poll(async () => y === (y = await scrolled()), { intervals: [150] }).toBe(true);
    // The rolling range moves on a day, so the focused day is no longer in it.
    options.from = 1;
    api.state.revision++;
    await page.clock.fastForward(5001);
    await expect(cell(page, 90)).toBeFocused();
    await expect(cell(page, 0)).toHaveCount(0);
    expect(await scrolled()).toBe(y);
  });

async function ctrlWheel(page: Page, deltaY: number) {
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, deltaY);
  await page.keyboard.up('Control');
}

const frames = (page: Page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
/** The position along the chart under x, in intervals from the start of the page. */
const intervalAt = (page: Page, x: number) =>
  chart(page)
    .locator('.plot')
    .evaluate((plot, x) => {
      const { left, width } = plot.getBoundingClientRect();
      return ((x - left) / width) * plot.querySelectorAll('[data-interval]').length;
    }, x);
/** The horizontal middle of an interval, with the pointer put there. */
async function pointAt(page: Page, i: number) {
  const box = (await cell(page, i).boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + box.height / 2);
  return x;
}

test('zooming out part of the way keeps the point under the pointer', async ({ page }) => {
  await setup(page);
  await open(page);
  await pointAt(page, 45);
  for (let i = 0; i < 5; i++) await ctrlWheel(page, -300);
  await frames(page);
  const x = await pointAt(page, 45);
  const before = await intervalAt(page, x);
  await ctrlWheel(page, 100);
  await expect.poll(() => width(cell(page, 45))).toBeCloseTo(100 * Math.exp(-0.35), 0);
  await frames(page);
  expect(Math.abs((await intervalAt(page, x)) - before)).toBeLessThan(0.1);
});

test('many small wheel steps do not move the point under the pointer', async ({ page }) => {
  await setup(page);
  await open(page);
  const x = await pointAt(page, 45);
  const before = await intervalAt(page, x);
  // Sent from the page, because this many through the browser's input takes too long.
  const steps = (deltaY: number, count: number) =>
    cell(page, 45).evaluate(
      async (target, { deltaY, count, x }) => {
        for (let i = 0; i < count; i++) {
          target.dispatchEvent(
            new WheelEvent('wheel', {
              deltaY,
              clientX: x,
              ctrlKey: true,
              bubbles: true,
              cancelable: true,
            }),
          );
          if (i % 10 === 9) await new Promise(requestAnimationFrame);
        }
      },
      { deltaY, count, x },
    );
  for (const [deltaY, count] of [
    [-1, 400],
    [-1, 400],
    [1, 400],
    [1, 200],
  ]) {
    await steps(deltaY, count);
    await frames(page);
    expect(Math.abs((await intervalAt(page, x)) - before)).toBeLessThan(0.1);
  }
});

for (const [width, metric] of [
  [360, 'cost'],
  [390, 'tokens'],
  [430, 'costPerPrompt'],
] as const)
  test(`the chart stays put as the zoom button shows and hides at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await setup(page, { days: 12 });
    await open(page, `?metric=${metric}`);
    await expect(widen(page)).toHaveCount(0);
    await scroller(page).scrollIntoViewIfNeeded();
    const top = async () => (await scroller(page).boundingBox())!.y;
    const start = await top();
    await pointAt(page, 6);
    await ctrlWheel(page, -200);
    await expect(fit(page)).toBeVisible();
    expect(await top()).toBe(start);
    await ctrlWheel(page, 300);
    await expect(fit(page)).toHaveCount(0);
    expect(await top()).toBe(start);
  });

test('fitting the chart keeps the selected interval in view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await setup(page, { days: 128 });
  await open(page);
  await widen(page).click();
  await cell(page, 8).click();
  await expect(cell(page, 8)).toHaveAttribute('aria-pressed', 'true');
  await frames(page);
  await fit(page).click();
  await frames(page);
  const view = (await scroller(page).boundingBox())!;
  const selected = (await cell(page, 8).boundingBox())!;
  expect(selected.x).toBeGreaterThanOrEqual(view.x);
  expect(selected.x + selected.width).toBeLessThanOrEqual(view.x + view.width);
});

test('a chart that returns after a failed refresh opens on the latest interval', async ({
  page,
}) => {
  await page.clock.install();
  await setup(page);
  let fail = false;
  await page.route('**/api/statistics', (route) =>
    fail ? route.fulfill({ status: 503, json: { error: 'unavailable' } }) : route.fallback(),
  );
  await open(page);
  await widen(page).click();
  fail = true;
  await page.clock.fastForward(5001);
  await expect(cells(page)).toHaveCount(0);
  fail = false;
  await page.clock.fastForward(5001);
  await expect(cells(page)).toHaveCount(90);
  await expect
    .poll(async () => {
      const { left, room, content } = await sizes(page);
      return content - room - left;
    })
    .toBeLessThan(1);
});

test('a chart that returns under an open tooltip does not fail to place it', async ({ page }) => {
  await page.clock.install();
  await setup(page);
  const failures: Error[] = [];
  page.on('pageerror', (error) => failures.push(error));
  let fail = false;
  await page.route('**/api/statistics', (route) =>
    fail ? route.fulfill({ status: 503, json: { error: 'unavailable' } }) : route.fallback(),
  );
  await open(page);
  await cell(page, 89).hover();
  await expect(tooltip(page)).toBeVisible();
  fail = true;
  await page.clock.fastForward(5001);
  await expect(cells(page)).toHaveCount(0);
  fail = false;
  await page.clock.fastForward(5001);
  await expect(cells(page)).toHaveCount(90);
  await cell(page, 88).hover();
  await expect(tooltip(page)).toBeVisible();
  expect(failures).toEqual([]);
});

for (const next of ['unavailable', 'complete'] as const)
  test(`the chart mounts after disabled statistics become ${next}`, async ({ page }) => {
    await page.clock.install();
    await setup(page);
    const failures: Error[] = [];
    page.on('pageerror', (error) => failures.push(error));
    let state: 'disabled' | typeof next = 'disabled';
    await page.route('**/api/statistics', (route) => {
      if (state === 'complete') return route.fallback();
      if (state === 'unavailable')
        return route.fulfill({ status: 503, json: { error: 'unavailable' } });
      return route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) });
    });
    await page.goto('/#/home');
    await expect(page.getByText(/Session figures are switched off/)).toBeVisible();
    state = next;
    await page.clock.fastForward(5001);
    if (next === 'complete') await expect(cells(page)).toHaveCount(90);
    else await expect(page.getByText('Unavailable', { exact: true }).first()).toBeVisible();
    expect(failures).toEqual([]);
  });

/** Where the pointer is within an interval, from 0 at its left edge to 1 at its right. */
async function under(target: Locator, x: number) {
  const box = (await target.boundingBox())!;
  return (x - box.x) / box.width;
}

test('Ctrl and wheel zoom about the pointer, between the fitted view and 100 px', async ({
  page,
}) => {
  const api = await setup(page);
  await open(page);
  await page.evaluate(() =>
    addEventListener('wheel', (e) => {
      if (e.ctrlKey && !e.defaultPrevented) document.body.dataset.leaked = 'true';
    }),
  );
  const fitted = await width(cell(page, 45));
  const posts = api.posts.length;
  const url = page.url();
  const box = (await cell(page, 45).boundingBox())!;
  const x = box.x + box.width * 0.5;
  await page.mouse.move(x, box.y + box.height / 2);
  const before = await under(cell(page, 45), x);
  for (let i = 0; i < 4; i++) await ctrlWheel(page, -100);
  await expect.poll(() => width(cell(page, 45))).toBeCloseTo(fitted * Math.exp(1.4), 0);
  // The same part of the same interval is still under the pointer.
  expect(Math.abs((await under(cell(page, 45), x)) - before)).toBeLessThan(0.15);
  await expect(fit(page)).toBeVisible();
  await expect(tooltip(page)).toContainText('15 May');

  for (let i = 0; i < 10; i++) await ctrlWheel(page, -300);
  await expect.poll(() => width(cell(page, 45))).toBeCloseTo(100, 0);
  expect(Math.abs((await under(cell(page, 45), x)) - before)).toBeLessThan(0.15);
  await ctrlWheel(page, -300);
  expect(await width(cell(page, 45))).toBeCloseTo(100, 0);

  for (let i = 0; i < 10; i++) await ctrlWheel(page, 300);
  await expect.poll(() => width(cell(page, 45))).toBeCloseTo(fitted, 1);
  await ctrlWheel(page, 300);
  await expect(widen(page)).toBeVisible();
  const end = await sizes(page);
  expect(end.content).toBe(end.room);
  await expect(page.locator('body')).not.toHaveAttribute('data-leaked');
  expect(api.posts.slice(posts).filter((p) => !p.statusOnly)).toEqual([]);
  expect(page.url()).toBe(url);
});

test('a plain wheel over the chart scrolls and does not zoom', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await setup(page);
  await open(page);
  await widen(page).click();
  await scroller(page).evaluate((e) => (e.scrollLeft = 0));
  await cell(page, 5).hover();
  const before = await width(cell(page, 5));
  await page.mouse.wheel(200, 0);
  await expect.poll(async () => (await sizes(page)).left).toBeGreaterThan(0);
  const y = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y);
  expect(await width(cell(page, 5))).toBe(before);
});

test('one button widens the intervals and fits them again', async ({ page }) => {
  await setup(page);
  await open(page);
  const fitted = await width(cell(page, 1));
  await widen(page).focus();
  await page.keyboard.press('Enter');
  await expect(fit(page)).toBeFocused();
  expect(await width(cell(page, 1))).toBeCloseTo(26, 0);
  // It opens on the latest interval.
  const wide = await sizes(page);
  expect(wide.left).toBeCloseTo(wide.content - wide.room, 0);
  await page.keyboard.press('Enter');
  await expect(widen(page)).toBeFocused();
  expect(await width(cell(page, 1))).toBeCloseTo(fitted, 1);
});

test('focus moves to the chart when the zoom button is no longer needed', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await setup(page, { days: 30 });
  await open(page);
  await expect(widen(page)).toHaveCount(0);
  await cell(page, 10).hover();
  await ctrlWheel(page, -200);
  await fit(page).focus();
  await page.keyboard.press('Enter');
  await expect(fit(page)).toHaveCount(0);
  await expect(cell(page, 29)).toBeFocused();
});

test('zoom follows the panel only when fitted, and lasts until the dates change', async ({
  page,
}) => {
  await page.clock.install();
  await setup(page, { days: 300 });
  await open(page);
  const fitted = await width(cell(page, 200));
  await page.setViewportSize({ width: 600, height: 900 });
  await expect.poll(() => width(cell(page, 200))).toBeLessThan(fitted);
  await widen(page).click();
  await cell(page, 200).hover();
  await ctrlWheel(page, -100);
  const zoomed = await width(cell(page, 200));
  expect(zoomed).toBeGreaterThan(30);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await width(cell(page, 200))).toBeCloseTo(zoomed, 1);
  await scroller(page).evaluate((e) => (e.scrollLeft = 500));

  await page.clock.fastForward(5001);
  await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
  expect(await width(cell(page, 200))).toBeCloseTo(zoomed, 1);
  expect((await sizes(page)).left).toBe(500);
  await page.getByRole('button', { name: /^Tokens/ }).click();
  await page.getByLabel('Group by').selectOption('model');
  await expect(chart(page)).toHaveAccessibleName('Tokens by model');
  expect(await width(cell(page, 200))).toBeCloseTo(zoomed, 1);
  await chart(page).getByRole('button', { name: 'Earlier days' }).click();
  await expect(cell(page, 100)).toBeVisible();
  expect(await width(cell(page, 100))).toBeCloseTo(zoomed, 1);
  await page.getByRole('combobox', { name: 'Project', exact: true }).selectOption('p7k2');
  await expect(chart(page)).toHaveAttribute('aria-busy', 'false');
  await expect(fit(page)).toBeVisible();

  await page.getByRole('button', { name: '30 days' }).click();
  await expect(widen(page)).toBeVisible();
  await expect(fit(page)).toHaveCount(0);
});

test.describe('pinch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  /** Real touches, which the browser can take for scrolling, unlike synthetic DOM events. */
  async function fingers(page: Page) {
    const client = await page.context().newCDPSession(page);
    return (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });
  }

  test('two fingers zoom about their centre without selecting', async ({ page }) => {
    await setup(page);
    await open(page);
    await widen(page).tap();
    await scroller(page).evaluate((e) => {
      e.scrollLeft = 1000;
      e.scrollIntoView({ block: 'center' });
    });
    const touch = await fingers(page);
    const box = (await scroller(page).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const point = async () => {
      const s = await sizes(page);
      return (s.left + x - box.x) / s.content;
    };
    const start = await point();
    const before = await width(cell(page, 45));
    const scrolled = await page.evaluate(() => scrollY);
    await touch('touchStart', [x - 30, y]);
    await touch('touchStart', [x - 30, y], [x + 30, y]);
    for (let d = 35; d <= 60; d += 5) await touch('touchMove', [x - d, y], [x + d, y]);
    await expect.poll(() => width(cell(page, 45))).toBeCloseTo(before * 2 ** 1.7, 0);
    expect(await point()).toBeCloseTo(start, 2);
    await touch('touchEnd');
    expect(await page.evaluate(() => scrollY)).toBe(scrolled);
    expect(await page.evaluate(() => visualViewport!.scale)).toBe(1);
    await expect(page).not.toHaveURL(/interval=/);
    await expect(tooltip(page)).toHaveCount(0);

    // Pinching in returns to the fitted view.
    await touch('touchStart', [x - 100, y], [x + 100, y]);
    for (let d = 90; d >= 10; d -= 10) await touch('touchMove', [x - d, y], [x + d, y]);
    await touch('touchEnd');
    await expect(widen(page)).toBeVisible();
    await expect(page).not.toHaveURL(/interval=/);
  });

  test('a second finger can start a pinch after the chart has begun to scroll', async ({
    page,
  }) => {
    await setup(page);
    await open(page);
    await widen(page).tap();
    await scroller(page).evaluate((e) => {
      e.scrollLeft = 1000;
      e.scrollIntoView({ block: 'center' });
    });
    const touch = await fingers(page);
    const box = (await scroller(page).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const before = await width(cell(page, 45));
    await touch('touchStart', [x, y]);
    for (let d = 10; d <= 60; d += 10) await touch('touchMove', [x + d, y]);
    await expect.poll(async () => (await sizes(page)).left).toBeLessThan(1000);
    await touch('touchStart', [x + 60, y], [x - 20, y]);
    for (let d = 5; d <= 30; d += 5) await touch('touchMove', [x + 60 + d, y], [x - 20 - d, y]);
    await expect.poll(() => width(cell(page, 45))).toBeCloseTo(before * (140 / 80) ** 1.7, 0);
    await touch('touchEnd');
    await expect(page).not.toHaveURL(/interval=/);
  });

  test('a small pinch in keeps the point between the fingers', async ({ page }) => {
    await setup(page);
    await open(page);
    await widen(page).tap();
    await scroller(page).evaluate((e) => {
      e.scrollLeft = 1000;
      e.scrollIntoView({ block: 'center' });
    });
    await frames(page);
    const touch = await fingers(page);
    const box = (await scroller(page).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const before = await intervalAt(page, x);
    await touch('touchStart', [x - 50, y]);
    await touch('touchStart', [x - 50, y], [x + 50, y]);
    for (let d = 48; d >= 40; d -= 2) await touch('touchMove', [x - d, y], [x + d, y]);
    await expect.poll(() => width(cell(page, 45))).toBeCloseTo(26 * 0.8 ** 1.7, 0);
    await frames(page);
    expect(Math.abs((await intervalAt(page, x)) - before)).toBeLessThan(0.1);
    await touch('touchEnd');
  });

  test('a finger resting outside the chart does not stop taps after a pinch', async ({ page }) => {
    await setup(page);
    await open(page);
    // Synthetic events, to say which fingers are where.
    const tapPrevented = await cell(page, 45).evaluate((target) => {
      const finger = (identifier: number, on: Element) =>
        new Touch({ identifier, target: on, clientX: 100 + identifier * 40, clientY: 100 });
      const rest = finger(0, document.querySelector('h2')!);
      const send = (type: string, touches: Touch[], changedTouches: Touch[]) => {
        const event = new TouchEvent(type, {
          touches,
          changedTouches,
          bubbles: true,
          cancelable: true,
        });
        changedTouches[0].target.dispatchEvent(event);
        return event.defaultPrevented;
      };
      const [a, b, tap] = [1, 2, 3].map((i) => finger(i, target));
      send('touchstart', [rest, a], [a]);
      send('touchstart', [rest, a, b], [b]);
      send('touchend', [rest, b], [a]);
      send('touchend', [rest], [b]);
      send('touchstart', [rest, tap], [tap]);
      return send('touchend', [rest], [tap]);
    });
    expect(tapPrevented).toBe(false);
  });

  test('one finger still scrolls the chart and the page, and taps select', async ({ page }) => {
    await setup(page);
    await open(page);
    await widen(page).tap();
    await scroller(page).evaluate((e) => {
      e.scrollLeft = 1000;
      e.scrollIntoView({ block: 'center' });
    });
    const touch = await fingers(page);
    const box = (await scroller(page).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const swipe = async (dx: number, dy: number) => {
      // Listen before swiping, but ignore pending scrollend events from positioning the chart.
      const scroll = await scroller(page).evaluateHandle((chart, horizontal) => {
        const target = horizontal ? chart : document;
        const position = () => (horizontal ? chart.scrollLeft : scrollY);
        const start = position();
        const state = { finished: false };
        target.addEventListener('scrollend', () => {
          if (position() !== start) state.finished = true;
        });
        return state;
      }, dx !== 0);
      await touch('touchStart', [x, y]);
      for (let i = 1; i <= 8; i++) await touch('touchMove', [x + (dx * i) / 8, y + (dy * i) / 8]);
      await touch('touchEnd');
      await expect.poll(() => scroll.evaluate((s) => s.finished)).toBe(true);
    };
    const before = await width(cell(page, 45));
    await swipe(120, 0);
    await expect.poll(async () => (await sizes(page)).left).toBeLessThan(950);
    const scrolled = await page.evaluate(() => scrollY);
    await swipe(0, -120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
    expect(await width(cell(page, 45))).toBe(before);
    await expect(page).not.toHaveURL(/interval=/);
    await cell(page, 45).tap();
    await expect(cell(page, 45)).toHaveAttribute('aria-pressed', 'true');
  });
});

test('zooming while a selection loads keeps the chart where it was on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  const api = await setup(page, { uneven: true });
  await open(page);
  // Open coverage above the chart changes height with the selection.
  await page.locator('summary').filter({ hasText: 'Coverage & dates' }).click();
  const y = await cell(page, 40).evaluate((e) => e.getBoundingClientRect().top + scrollY - 250);
  await page.evaluate((y) => scrollTo(0, y), y);
  const top = () => chart(page).evaluate((element) => element.getBoundingClientRect().top);
  const start = await top();
  api.delay();
  await cell(page, 40).dispatchEvent('click');
  await expect(breakdown(page)).toHaveAttribute('aria-busy', 'true');
  const box = (await scroller(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await ctrlWheel(page, -100);
  await expect(fit(page)).toBeVisible();
  api.respond();
  await expect(breakdown(page)).toHaveAttribute('aria-busy', 'false');
  await expect.poll(async () => Math.abs((await top()) - start)).toBeLessThan(1.5);
});
