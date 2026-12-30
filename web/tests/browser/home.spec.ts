import { test, expect, type Page } from '@playwright/test';
import { advanceTime, stopClock } from './home-clock';
import { mockApi } from './mock-api';
import { catalogueResponse, report, row } from '../../src/lib/testing/home';
import type { Catalogue, Report, StatisticsRequest, Status } from '../../src/lib/api/statistics';

const filtered = '#/home?period=30d&project=p7k2&metric=costPerPrompt&groupBy=model';
const weekly = '#/home?from=2026-06-01&to=2026-06-30&granularity=weekly&interval=2026-06-08';
async function breadcrumbs(page: Page, current: string, ...ancestors: string[]) {
  const nav = page.getByRole('navigation', { name: 'View' });
  await expect(nav.locator('[aria-current]')).toHaveText([current]);
  await expect(nav.locator('a[aria-current]')).toHaveCount(0);
  await expect(nav.locator('[aria-current]')).toHaveAttribute('aria-current', 'page');
  const links = nav.getByRole('link');
  await expect(links).toHaveText(ancestors);
  for (const link of await links.all()) {
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    expect(
      await link.evaluate((a) => {
        const probe = document.createElement('span');
        probe.style.color = 'var(--accent)';
        a.append(probe);
        const matches = getComputedStyle(a).color === getComputedStyle(probe).color;
        probe.remove();
        return matches;
      }),
    ).toBe(true);
  }
}

async function setup(page: Page) {
  await mockApi(page);
  let publication = 1;
  let parentOffset = 50;
  let loading: 'empty' | 'childless' | undefined;
  const analyses: string[] = [];
  const posts: StatisticsRequest[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/analysis')) analyses.push(r.url());
  });
  await page.route('**/api/statistics', async (route) => {
    expect(route.request().method()).toBe('POST');
    const body: StatisticsRequest = route.request().postDataJSON();
    posts.push(body);
    const revision = `r${publication}`;
    const response = report(body, revision);
    const parent = { ...row('root', 'Parent'), children: 1 };
    const child = { ...row('browser-smoke', 'Child session'), parent: 'root' };
    const roots = Array.from({ length: 50 }, (_, i) => row(`fixture-${i}`, `Example ${i}`));
    roots[32] = parent;
    response.sessions = {
      items: body.list?.parent
        ? [child]
        : body.sessions?.offset === parentOffset
          ? roots
          : roots.map((_, i) => row(`first-${i}`, `First ${i}`)),
      total: body.list?.parent ? 1 : 100,
      matches: 101,
    };
    if (loading) {
      if (body.sessions?.offset)
        return route.fulfill({ status: 400, json: { error: 'invalidPage' } });
      response.status = 'loading';
      response.progress.total = 51;
      parent.children = 0;
      const items = loading === 'empty' ? [] : roots;
      response.progress.checked = items.length;
      response.sessions = { items, total: items.length, matches: items.length };
    }
    const { sessions, chart, options, groups, figures, undated, selected, range, ...status } =
      response;
    await route.fulfill({ json: body.statusOnly ? status : response });
  });
  return {
    analyses,
    posts,
    advance: (phase?: 'empty' | 'childless') => {
      publication++;
      loading = phase;
      if (phase) parentOffset = 0;
    },
  };
}

test('breadcrumbs follow project selection, bookmarks and session origin', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) => {
    const body = route.request().postDataJSON();
    const r = report(body);
    const project = { total: 2, items: [...r.options.items, { ref: 'none', name: null }] };
    r.filterOptions = { project, agent: r.options, model: r.options, provider: r.options };
    return route.fulfill({ json: r });
  });
  await page.goto('/#/home');
  const project = page.getByRole('combobox', { name: 'Project', exact: true });
  const session = page.getByRole('button', { name: 'Synthetic session', exact: true });
  await breadcrumbs(page, 'Home');
  await project.selectOption('p7k2');
  await breadcrumbs(page, 'Atlas', 'Home');
  await expect(page).toHaveURL(/project=p7k2/);
  await page.reload();
  await breadcrumbs(page, 'Atlas', 'Home');
  await project.selectOption('none');
  await breadcrumbs(page, 'No project', 'Home');
  await project.selectOption('');
  await breadcrumbs(page, 'Home');
  await session.press('Enter');
  await breadcrumbs(page, 'Session', 'Home');
  await page.getByRole('link', { name: 'Home', exact: true }).press('Enter');
  await breadcrumbs(page, 'Home');
});

test('Home confirms keyboard copies in place and resets after the latest success', async ({
  page,
}) => {
  await setup(page);
  await stopClock(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
  });
  await page.goto('/' + filtered);
  await expect(page.getByText('101 matching sessions')).toBeVisible();
  const button = page.getByRole('navigation').getByRole('button');
  const status = page.getByTestId('live-status');
  const before = await status.boundingBox();
  await button.press('Enter');
  await expect(button).toHaveAccessibleName('Copied');
  await expect(button).toBeFocused();
  await expect(page.getByRole('navigation').getByRole('status')).toHaveText('View link copied.');
  expect(await status.boundingBox()).toEqual(before);
  await advanceTime(page, 1500);
  await button.press('Space');
  await advanceTime(page, 1000);
  await expect(button).toHaveAccessibleName('Copied');
  await advanceTime(page, 1000);
  await expect(button).toHaveAccessibleName('Copy view link');
});

for (const width of [1280, 360])
  test(`Home holds list height during a refresh at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const api = await setup(page);
    await stopClock(page);
    await page.goto('/' + filtered);
    await expect(page.getByText('101 matching sessions')).toBeVisible();
    const search = page.getByRole('searchbox', { name: 'Search sessions' });
    await search.click();
    await search.pressSequentially('typed');
    await page.getByRole('button', { name: 'Clear search' }).press('Enter');
    await expect(search).toHaveValue('');
    await expect(page.getByText('101 matching sessions')).toBeVisible();
    await page.evaluate(() => scrollTo(0, 1500));
    api.advance('empty');
    await advanceTime(page, 5000);
    await expect(page.getByText('0 matching sessions', { exact: true })).toBeVisible();
    await page.mouse.wheel(0, 100);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1500);
    api.advance();
    await advanceTime(page, 5000);
    await expect(page.getByText('101 matching sessions')).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(1500);
  });
for (const width of [1280, 360])
  test(`Home restores private list state and scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    const { analyses, posts } = await setup(page);
    await page.goto('/?token=secret' + filtered);
    const search = page.getByRole('searchbox', { name: 'Search sessions' });
    await expect(page.getByText('101 matching sessions')).toBeVisible();
    expect(analyses).toEqual([]);
    expect(posts[0]).toMatchObject({
      period: '30d',
      grain: 'day',
      project: 'p7k2',
      metric: 'perPrompt',
      group: 'model',
    });
    await search.fill('private words');
    if (width > 760)
      await page
        .getByRole('columnheader', { name: 'Cost (USD)' })
        .getByRole('button')
        .press('Enter');
    else await page.getByLabel('Sort by').selectOption('cost');
    await page.getByRole('button', { name: 'Next sessions' }).click();
    const expand = page.getByRole('button', { name: 'Show 1 child of Parent' });
    await expand.press('Enter');
    const child = page.getByRole('button', { name: 'Child session', exact: true });
    await expect(child).toBeVisible();
    expect(posts[posts.length - 1]?.list).toMatchObject({
      text: 'private words',
      sort: 'cost',
      parent: 'root',
      tree: true,
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await child.focus();
    const y = await page.evaluate(() => scrollY);
    expect(y).toBeGreaterThan(0);
    await child.press('Enter');
    await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
    await expect(page).toHaveURL(/#\/session\/browser-smoke\?view=river/);
    await breadcrumbs(page, 'Session', 'Home', 'Atlas');
    await expect(page.getByRole('link', { name: 'Atlas' })).toBeVisible();
    expect(analyses[0]).toMatch(/\/api\/sessions\/browser-smoke\/analysis$/);
    await page.goBack();
    await breadcrumbs(page, 'Atlas', 'Home');
    await expect(child).toBeVisible();
    await expect(search).toHaveValue('private words');
    if (width > 760)
      await expect(page.getByRole('columnheader', { name: /Cost/ })).toHaveAttribute(
        'aria-sort',
        'descending',
      );
    else await expect(page.getByLabel('Sort by')).toHaveValue('cost');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    await page.goForward();
    await breadcrumbs(page, 'Session', 'Home', 'Atlas');
    await page.getByRole('link', { name: 'Atlas' }).click();
    await breadcrumbs(page, 'Atlas', 'Home');
    await expect(page.getByRole('combobox', { name: 'Project' })).toHaveValue('p7k2');
    await expect(child).toBeVisible();
    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await expect(search).toHaveValue('private words');
    await breadcrumbs(page, 'Home');
    expect(page.url()).not.toContain('project=');
    await page.getByRole('button', { name: 'Copy view link' }).click();
    const input = page.getByRole('textbox', { name: 'View link' });
    await expect(input).toBeFocused();
    await expect(page.getByRole('button', { name: 'Copy view link' })).toBeVisible();
    await expect(page.getByRole('status', { name: 'View link status' })).toContainText(
      'Clipboard access is unavailable',
    );
    expect(await input.inputValue()).toContain(
      'period=30d&granularity=daily&metric=costPerPrompt&groupBy=model',
    );
    expect(await input.inputValue()).not.toMatch(/secret|Atlas|private|System/);
    expect(
      await page.evaluate(() => JSON.stringify([history.state, localStorage, sessionStorage])),
    ).not.toMatch(/private|Atlas|System|Child session/);
    await page.reload();
    await expect(search).toHaveValue('');
    if (width > 760)
      await expect(page.getByRole('columnheader', { name: /Cost/ })).toHaveAttribute(
        'aria-sort',
        'descending',
      );
    else await expect(page.getByLabel('Sort by')).toHaveValue('cost');
  });

test('Back restores the page, expanded rows and scroll after a new publication', async ({
  page,
}) => {
  const { advance, posts } = await setup(page);
  await page.goto('/' + filtered);
  await page.getByRole('button', { name: 'Next sessions' }).click();
  await page.getByRole('button', { name: 'Show 1 child of Parent' }).click();
  const child = page.getByRole('button', { name: 'Child session', exact: true });
  await child.focus();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  await child.press('Enter');
  await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
  const before = posts.length;
  advance();
  await page.goBack();
  await expect(child).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
  await expect(page.getByRole('button', { name: 'Previous sessions' })).toBeVisible();
  expect(posts.slice(before).filter((p) => p.list?.parent)).toEqual([
    expect.objectContaining({
      revision: 'r2',
      listRevision: 'r2-all',
      list: expect.objectContaining({ parent: 'root' }),
      sessions: { offset: 0, limit: 50 },
    }),
  ]);
});

test('keyboard scrolling during provisional results replaces the previous position', async ({
  page,
}) => {
  await page.clock.install();
  const { advance } = await setup(page);
  await page.goto('/' + filtered);
  await expect(page.getByText('101 matching sessions')).toBeVisible();
  await page.getByRole('button', { name: 'Next sessions' }).click();
  await page.getByRole('button', { name: 'Show 1 child of Parent' }).click();
  const child = page.getByRole('button', { name: 'Child session', exact: true });
  await expect(child).toBeVisible();
  await page.evaluate(() => scrollTo(0, 700));
  advance('childless');
  await page.clock.fastForward(5001);
  await expect(page.getByText('50 matching sessions')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Parent', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('button', { name: 'Example 49', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(700);
  await page.keyboard.press('Home');
  const first = page.getByRole('button', { name: 'Example 0', exact: true });
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport();
  const position = await page.evaluate(() => scrollY);
  advance();
  await page.clock.fastForward(5001);
  await expect(child).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(position);
});
for (const width of [1280, 390])
  test(`title navigation cancels pending Back scroll at ${width}px`, async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height: 400 });
    const { advance } = await setup(page);
    await page.goto('/' + filtered);
    await page.getByRole('button', { name: 'Next sessions' }).click();
    await page.getByRole('button', { name: 'Show 1 child of Parent' }).click();
    const child = page.getByRole('button', { name: 'Child session', exact: true });
    await child.focus();
    const before = await page.evaluate(() => scrollY);
    await child.press('Enter');
    await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
    advance('childless');
    await page.goBack();
    await expect(page.getByText('50 matching sessions', { exact: true })).toBeVisible();
    await expect(child).toHaveCount(0);
    const first = page.getByRole('button', { name: 'Example 0', exact: true });
    await page.getByRole('button', { name: 'Example 49', exact: true }).press('Home');
    await expect(first).toBeFocused();
    await expect(first).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBeLessThan(before);
    advance();
    await page.clock.fastForward(5001);
    await expect(child).toBeVisible();
    await expect(first).toBeFocused();
    await expect(first).toBeInViewport();
  });
for (const phase of ['empty', 'childless'] as const) {
  test(`Back retains expansion and scroll through ${phase} loading results`, async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize({ width: 1280, height: 300 });
    const { advance, posts } = await setup(page);
    await page.goto('/' + filtered);
    await page.getByRole('button', { name: 'Next sessions' }).click();
    const expand = page.getByRole('button', { name: 'Show 1 child of Parent' });
    await expand.click();
    const child = page.getByRole('button', { name: 'Child session', exact: true });
    await child.focus();
    const before = await page.evaluate(() => scrollY);
    expect(before).toBeGreaterThan(0);
    await child.press('Enter');
    await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
    await page.evaluate(() => scrollTo(0, 892));
    advance(phase);
    await page.goBack();
    await expect(
      page.getByText(`${phase === 'empty' ? 0 : 50} matching sessions`, { exact: true }),
    ).toBeVisible();
    await expect(child).toHaveCount(0);
    await expect(expand).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).not.toBe(before);
    advance();
    await page.clock.fastForward(5001);
    await expect(child).toBeVisible();
    await expect(expand).toHaveAttribute('aria-expanded', 'true');
    expect(posts.filter((p) => p.list?.parent).map((p) => p.revision)).toEqual(['r1', 'r3']);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
    advance();
    await page.clock.fastForward(5001);
    await expect.poll(() => posts.filter((p) => p.list?.parent).length).toBe(3);
    await expect(child).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
    await page.evaluate(() => scrollTo(0, 100));
    advance();
    await page.clock.fastForward(5001);
    await expect.poll(() => posts.filter((p) => p.list?.parent).length).toBe(4);
    await expect(child).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(100);
    await child.click();
    await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

test('session links do not activate Home; explicit links override the manual grain', async ({
  page,
}) => {
  const { posts } = await setup(page);
  await page.goto('/#/session/browser-smoke?call=2');
  await breadcrumbs(page, 'Session', 'Home');
  await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
  expect(posts).toEqual([]);
  await page.getByRole('link', { name: 'Highwater Home' }).press('Enter');
  const grain = page.getByLabel('Chart granularity');
  await grain.getByRole('button', { name: 'Monthly' }).click();
  await page.goto('/' + weekly);
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Weekly');
  await expect(page.getByRole('button', { name: 'Clear interval: 8 Jun 2026' })).toBeVisible();
  await page.goBack();
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Monthly');
  await page.goForward();
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Weekly');
  await page.reload();
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Weekly');
  await page.goto('/#/home');
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Monthly');
  await page.goto('/#/home?project=a&project=b');
  await expect(page.getByText(/invalid settings/)).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search sessions' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Project' })).toHaveValue('');
  await expect(page).toHaveURL(/#\/home\?period=90d&granularity=monthly$/);
});

test('calendar recovery automatically reapplies saved filters without exposing other rows', async ({
  page,
}) => {
  await page.clock.install();
  await mockApi(page);
  let available = false;
  const requests: StatisticsRequest[] = [];
  await page.route('**/api/statistics', (route) => {
    const q = route.request().postDataJSON();
    if (!q.statusOnly) requests.push(q);
    if (!available) return route.fulfill({ json: catalogueResponse(q, 'calendar', false) });
    const r = report(q, 'back');
    const { sessions, chart, groups, options, figures, undated, range, selected, ...status } = r;
    return route.fulfill({ json: q.statusOnly ? status : r });
  });
  await page.goto('/#/home?period=7d&model=p7k2&provider=p7k2');
  await expect(page.getByText(/The reporting calendar is unavailable/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Clear model and provider filters' }),
  ).toBeVisible();
  await expect(page.getByRole('grid')).toHaveCount(0);
  await expect(page.locator('tr.entry')).toHaveCount(0);
  await expect(page.getByLabel('Last changed').locator('option[value="today"]')).toBeDisabled();
  available = true;
  await page.clock.fastForward(5001);
  await expect(page.getByRole('button', { name: 'Synthetic session' })).toBeVisible();
  for (const request of requests)
    expect(request).toMatchObject({
      allowCatalogueFallback: true,
      period: '7d',
      model: 'p7k2',
      provider: 'p7k2',
    });
  await expect(page).toHaveURL(/model=p7k2&provider=p7k2/);
});

for (const figures of [true, false])
  test(`mobile rows show duration once with figures ${figures}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockApi(page);
    await page.route('**/api/statistics', (route) => {
      const request = route.request().postDataJSON();
      function withDuration(result: Report | Catalogue | Status) {
        if ('sessions' in result && result.sessions)
          result.sessions.items[0].metadata.durationMs = 90000;
        return result;
      }
      return route.fulfill({
        json: withDuration(figures ? report(request) : catalogueResponse(request)),
      });
    });
    await page.goto('/#/home');
    const row = page.locator('tr.entry').first();
    await expect(row.locator('.mobile')).toContainText('Duration');
    await expect(row.locator('td').nth(2)).toBeHidden();
    await expect(row.locator('td:visible')).toHaveCount(figures ? 2 : 1);
    if (!figures) await expect(page.getByText('Catalogue · All dates')).toBeVisible();
  });

test('disabled statistics leave catalogue browsing available without automatic analysis', async ({
  page,
}) => {
  const { analyses } = await setup(page);
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) }),
  );
  await page.goto('/#/home');
  await expect(page.getByText(/Session figures are switched off/)).toBeVisible();
  await expect(page.getByText('Catalogue · All dates')).toBeVisible();
  await expect(page.getByRole('columnheader', { name: /Calls|Cost|Peak/ })).toHaveCount(0);
  expect(analyses).toEqual([]);
  await page.getByText('Sanitized browser smoke fixture', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
  expect(analyses).toHaveLength(1);
});

test('a delayed viewer update cannot replace Home or an unrelated anchor', async ({ page }) => {
  await setup(page);
  await page.goto('/#session=browser-smoke&pin=1');
  await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 1');
  await page.evaluate(() => (location.hash = '#/home'));
  await expect(page.getByRole('searchbox', { name: 'Search sessions' })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/#\/home\?/);
  await page.goBack();
  await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 1');
  await page.evaluate(() => (location.hash = '#selected-item-summary'));
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/#selected-item-summary$/);
  await page.getByRole('button', { name: 'Next call', exact: true }).click();
  await expect(page).toHaveURL(/#\/session\/browser-smoke\?.*call=2/);
  await page.reload();
  await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
});

test('Back before a session has finished opening logs no error', async ({ page }) => {
  // The view starts its River in a later frame, which the test holds back.
  await page.clock.install();
  await setup(page);
  const failures: Error[] = [];
  page.on('pageerror', (error) => failures.push(error));
  await page.goto('/#/home');
  await expect(page.getByRole('button', { name: 'First 0', exact: true })).toBeVisible();
  await page.clock.pauseAt(Date.now() + 1000);
  await page.getByRole('button', { name: 'First 0', exact: true }).click();
  await expect(page.getByText('Drawing the River…')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('region', { name: 'Home' })).toBeVisible();
  await page.clock.runFor(200);
  expect(failures).toEqual([]);
});
