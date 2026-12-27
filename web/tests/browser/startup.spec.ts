import { expect, test } from '@playwright/test';
import { catalogueHeaders, mockApi } from './mock-api';
import { catalogueResponse, report } from '../../src/lib/testing/home';
import type { StatisticsRequest } from '../../src/lib/api/statistics';

test('the Copilot badge leaves room for the session title at 340px', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await mockApi(page);
  await page.route('**/api/sessions', (route) =>
    route.fulfill({
      headers: catalogueHeaders('"catalog-v0"'),
      json: {
        sessions: [
          {
            id: 'browser-smoke',
            fileName: 'browser-smoke.jsonl',
            displayName: 'Review the release notes',
            harness: 'copilot',
            startedAt: null,
            modifiedAt: null,
            workingDirectory: null,
            byteSize: 1,
          },
        ],
      },
    }),
  );
  await page.goto('/#/session/browser-smoke');
  const label = page.locator('.session-label');
  await expect(label).toHaveAttribute('title', '[Copilot app and CLI] Review the release notes');
  await expect(label).toHaveText('[Copilot] Review the release notes');
  expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

for (const latest of [false, true]) {
  test.describe(latest ? '--latest' : 'default startup', () => {
    test.beforeEach(async ({ page }) => {
      await mockApi(page);
      if (latest)
        await page.route('**/', async (route) => {
          const response = await route.fetch();
          await route.fulfill({
            response,
            body: (await response.text()).replace('<body>', '<body data-latest>'),
          });
        });
    });
    test('first visit, explicit Home, bookmarks and history', async ({ page }) => {
      const requests: StatisticsRequest[] = [];
      const analyses: string[] = [];
      page.on('request', (r) => {
        if (r.url().endsWith('/analysis')) analyses.push(r.url());
      });
      await page.route('**/api/statistics', (route) => {
        const request = route.request().postDataJSON();
        requests.push(request);
        return route.fulfill({ json: report(request) });
      });
      const row = page.getByRole('button', { name: 'Synthetic session' });
      const session = page.getByRole('application', { name: 'Context River' });
      await page.goto('/');
      if (latest) {
        await expect(session).toBeVisible();
        expect(requests).toEqual([]);
        await page.getByRole('link', { name: 'Home', exact: true }).click();
      }
      await expect(row).toBeVisible();
      expect(analyses).toHaveLength(latest ? 1 : 0);
      expect(requests[0]).toMatchObject({
        period: '90d',
        grain: 'day',
        metric: 'cost',
        group: 'project',
      });
      for (const key of ['project', 'interval', 'undated'])
        expect(requests[0]).not.toHaveProperty(key);
      await expect(page.getByRole('combobox', { name: 'Project' })).toHaveValue('');
      await expect(page.getByRole('button', { name: 'Daily' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      const checkWeekly = async () => {
        await page.goto('/#/home?granularity=weekly');
        await page.reload();
        await expect(page.getByRole('button', { name: 'Weekly' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
      };
      if (latest) return checkWeekly();
      await page.getByRole('button', { name: 'Monthly' }).click();
      await expect(page).toHaveURL(/granularity=monthly/);
      const bookmark = page.url();
      await row.press('Enter');
      await expect(session).toBeVisible();
      await expect(page.getByRole('region', { name: 'Sessions' })).toHaveCount(0);
      await page.goBack();
      await expect(page).toHaveURL(bookmark);
      await expect(row).toBeVisible();
      await page.goForward();
      await expect(session).toBeVisible();
      const count = requests.length;
      await page.reload();
      await expect(session).toBeVisible();
      expect(requests).toHaveLength(count);
      await page.getByRole('link', { name: 'Highwater Home' }).click();
      await expect(row).toBeVisible();
      await checkWeekly();
      await page.goto('/#/home');
      await expect(page).toHaveURL(bookmark);
      await page.reload();
      await expect(row).toBeVisible();
    });
    test('an unrelated fragment uses the configured opening page', async ({ page }) => {
      await page.route('**/api/statistics', (route) => route.fulfill({ json: report() }));
      await page.goto('/#unrelated');
      const session = page.getByRole('application', { name: 'Context River' });
      if (latest) {
        await expect(session).toBeVisible();
        await expect(page).toHaveURL(/#unrelated$/);
      } else {
        const row = page.getByRole('button', { name: 'Synthetic session' });
        await expect(page).toHaveURL(/#\/home\?/);
        await row.click();
        await expect(session).toBeVisible();
        await page.goBack();
        await expect(row).toBeVisible();
      }
    });
    if (!latest)
      test('a malformed session link shows a notice and opens the first session', async ({
        page,
      }) => {
        await page.goto('/#/session/');
        await expect(page.getByRole('status', { name: 'View link status' })).toContainText(
          'invalid',
        );
        await expect(page.locator('.session-label')).toHaveAttribute(
          'data-session-id',
          'browser-smoke',
        );
      });
    test('an empty catalogue explains where to look', async ({ page }) => {
      await page.route('**/api/sessions', (route) =>
        route.fulfill({ headers: catalogueHeaders('"empty"'), json: { sessions: [] } }),
      );
      await page.route('**/api/source-locations', (route) => route.fulfill({ status: 503 }));
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'No sessions discovered' })).toBeVisible();
      await expect(page.getByText(/Check the terminal/)).toBeVisible();
    });
    for (const link of [
      '#/session/browser-smoke?call=2',
      ...(!latest ? ['#session=browser-smoke&pin=2', '#v=1&session=browser-smoke&pin=2'] : []),
    ])
      test(`direct link ${link} does not request statistics`, async ({ page }) => {
        await page.route('**/api/sessions', (route) =>
          route.fulfill({
            headers: catalogueHeaders('"catalog-v0"'),
            json: {
              sessions: ['newer', 'browser-smoke'].map((id) => ({
                id,
                displayName: id,
                fileName: id + '.jsonl',
                startedAt: null,
                modifiedAt: null,
                workingDirectory: null,
                byteSize: 1,
              })),
            },
          }),
        );
        const posts: string[] = [];
        page.on('request', (r) => {
          if (r.url().endsWith('/statistics')) posts.push(r.url());
        });
        await page.goto('/' + link);
        await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
        await expect(page.locator('.session-label')).toHaveAttribute(
          'data-session-id',
          'browser-smoke',
        );
        expect(posts).toEqual([]);
      });
  });
}

for (const width of [1280, 390])
  for (const state of width === 390 ? ['disabled', 'failed', 'no prompt search'] : ['disabled']) {
    test(`keyboard search at ${width}px: ${state}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await mockApi(page);
      await page.route('**/api/statistics', (route) => {
        if (state === 'failed')
          return route.fulfill({ status: 503, json: { error: 'unavailable' } });
        const r = report(route.request().postDataJSON());
        r.index = { status: 'disabled' };
        if (state === 'no prompt search') return route.fulfill({ json: r });
        return route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) });
      });
      if (state === 'disabled')
        await page.route('**/api/sessions', (route) =>
          route.fulfill({
            headers: catalogueHeaders('"catalog-v0"'),
            json: {
              sessions: Array.from({ length: 40 }, (_, i) => ({
                id: `item-${i}`,
                displayName: `Sanitized task ${i}`,
                fileName: `item-${i}.jsonl`,
                startedAt: null,
                modifiedAt: null,
                workingDirectory: null,
                byteSize: 1,
              })),
            },
          }),
        );
      await page.goto('/');
      if (state === 'failed') {
        await expect(page.getByText(/Home could not load the session list/)).toBeVisible();
        await expect(page.getByLabel('Search sessions')).toHaveCount(0);
        await expect(page.getByText('Reading sessions', { exact: true })).toHaveCount(0);
        await page.route('**/api/statistics', (route) =>
          route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) }),
        );
        await page.getByRole('button', { name: 'Retry statistics' }).press('Enter');
      }
      if (state === 'no prompt search') {
        await page.getByRole('searchbox').fill('Synthetic');
        await expect(
          page.getByText(
            'Prompt search is off. Only titles and other catalogue fields were searched.',
          ),
        ).toBeVisible();
        await page.getByRole('button', { name: 'Synthetic session' }).press('Enter');
      } else {
        const search = page.getByRole('searchbox', { name: 'Search sessions' });
        await search.fill('sanitized');
        await expect(page.getByText(/Prompt search is off/)).toBeVisible();
        await search.press('ArrowDown');
        await expect(
          page.getByRole('button', { name: 'Sanitized browser smoke fixture' }),
        ).toBeFocused();
        await page.keyboard.press('Enter');
      }
      await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
      await page.goBack();
      const search = page.getByLabel('Search sessions');
      await expect(search).toHaveValue(state === 'no prompt search' ? 'Synthetic' : 'sanitized');
      if (state === 'disabled') {
        await search.fill('task 7');
        await page.goForward();
        await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
        await page.goBack();
        await expect(search).toHaveValue('task 7');
      }
      expect(
        await page.evaluate(() =>
          JSON.stringify([location.href, history.state, localStorage, sessionStorage]),
        ),
      ).not.toMatch(/sanitized|Synthetic/);
      await page.reload();
      await expect(search).toHaveValue('');
    });
  }
