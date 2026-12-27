import { expect, test } from '@playwright/test';
import { mockApi } from './mock-api';
import { advanceTime, settleHome, stopClock } from './home-clock';
import { catalogueResponse, report } from '../../src/lib/testing/home';

test('only the old sort and grouping survive a visit and a reload', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) }),
  );
  const key = 'highwater.sessionBrowser.v1';
  await page.addInitScript((key) => {
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          includeChildren: true,
          sort: { key: 'harness', direction: 'asc' },
          harness: 'codex',
          project: 'old',
          changed: 'today',
          cost: 'over20',
          search: 'private',
        }),
      );
  }, key);
  await page.goto('/');
  const search = page.getByRole('searchbox');
  const children = page.getByLabel('Child sessions', { exact: true });
  await expect(search).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Agent' })).toHaveValue('');
  await expect(page.getByLabel('Sort by')).toHaveValue('agent');
  await expect(page.getByLabel('Reverse sort, currently ascending')).toBeVisible();
  await expect(children).toHaveValue('individual');
  await search.fill('nonexistent');
  await expect(page.getByText('No sessions match this search.')).toBeVisible();
  await children.selectOption('grouped');
  await expect
    .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key))
    .toEqual({ version: 1, includeChildren: false, sort: { key: 'harness', direction: 'asc' } });
  await page.reload();
  await expect(search).toHaveValue('');
  await expect(children).toHaveValue('grouped');
  await expect(page.getByRole('button', { name: 'Sanitized browser smoke fixture' })).toBeVisible();
});

for (const width of [1280, 390]) {
  test.describe(`Home startup at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });
    test.beforeEach(async ({ page }) => {
      await mockApi(page);
      await stopClock(page);
    });

    test('a failed poll and recovery preserve the search and chart focus', async ({ page }) => {
      let fail = false;
      await page.route('**/api/statistics', (route) => {
        if (fail) return route.fulfill({ status: 503, json: { error: 'unavailable' } });
        const q = route.request().postDataJSON();
        const r = report(q);
        const { sessions, chart, options, groups, figures, undated, selected, range, ...status } =
          r;
        return route.fulfill({ json: q.statusOnly ? status : r });
      });
      await page.goto('/');
      const search = page.getByRole('searchbox');
      await search.fill('task 5');
      await advanceTime(page, 500);
      const daily = page.getByRole('button', { name: 'Daily' });
      await daily.focus();
      fail = true;
      await advanceTime(page, 5000);
      await expect(page.getByText(/could not load the session list/)).toBeVisible();
      await expect(search).toHaveValue('task 5');
      fail = false;
      await advanceTime(page, 5000);
      await expect(page.getByText('1 matching session')).toBeVisible();
      await expect(search).toHaveValue('task 5');
      await expect(daily).toBeFocused();
    });

    for (const next of ['loading', 'disabled', 'calendar'] as const) {
      test(`pending goes directly to ${next} without a second list`, async ({ page }) => {
        let pending = true;
        let complete = false;
        await page.route('**/api/statistics', (route) => {
          const q = route.request().postDataJSON();
          if (!pending && next !== 'loading')
            return route.fulfill({ json: catalogueResponse(q, next, next !== 'calendar') });
          const r = report(q, pending ? 'first' : complete ? 'done' : 'partial');
          r.progress.total = 3;
          r.progress.checked = pending ? 0 : complete ? 3 : 1;
          r.status = complete ? 'complete' : 'loading';
          const { sessions, chart, options, groups, figures, undated, selected, range, ...status } =
            r;
          if (pending) return route.fulfill({ json: { ...status, status: 'pending' } });
          return route.fulfill({ json: q.statusOnly ? status : r });
        });
        // Record even a transient search field or a replacement between assertions.
        await page.addInitScript(() => {
          const fields = new Set<Element>();
          new MutationObserver(() => {
            document
              .querySelectorAll('[aria-label="Search sessions"]')
              .forEach((field) => fields.add(field));
            document.documentElement.dataset.fields = String(fields.size);
          }).observe(document, { childList: true, subtree: true });
        });
        await page.goto('/');
        await advanceTime(page, 1500);
        const home = page.getByRole('region', { name: 'Home', exact: true });
        const reading = home.getByRole('status').filter({ hasText: /^Reading sessions$/ });
        await expect(reading).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-fields', '0');
        await expect(home.getByText(/No sessions|matching sessions/)).toHaveCount(0);
        const daily = page.getByRole('button', { name: 'Daily' });
        if (next === 'loading') await daily.focus();
        pending = false;
        await advanceTime(page, 1000);
        await expect(reading).toHaveCount(0);
        const search = home.getByRole('searchbox');
        if (next === 'loading') {
          await expect(daily).toBeFocused();
          await expect(home.getByRole('button', { name: 'Synthetic session' })).toBeVisible();
          await search.focus();
          complete = true;
          await advanceTime(page, 5000);
          await expect(search).toBeFocused();
        } else {
          await expect(
            home.getByText(
              next === 'disabled'
                ? /Session figures are switched off/
                : /reporting calendar is unavailable/,
            ),
          ).toBeVisible();
          await expect(
            home.getByRole('button', { name: 'Sanitized browser smoke fixture' }),
          ).toBeVisible();
        }
        await expect(page.locator('html')).toHaveAttribute('data-fields', '1');
        await expect(
          home.getByRole('button', { name: /Show sessions in selection|Switch to session list/ }),
        ).toHaveCount(0);
      });
    }

    test('a disconnected start does not show catalogue rows and recovers on retry', async ({
      page,
    }) => {
      let offline = true;
      await page.route('**/api/statistics', (route) =>
        offline
          ? route.abort()
          : route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) }),
      );
      await page.goto('/');
      await expect(page.getByText(/Home cannot connect/)).toBeVisible();
      await expect(page.getByLabel('Search sessions')).toHaveCount(0);
      await expect(page.getByText('Reading sessions', { exact: true })).toHaveCount(0);
      offline = false;
      await page.getByRole('button', { name: 'Retry statistics' }).press('Enter');
      await expect(
        page.getByRole('button', { name: 'Sanitized browser smoke fixture' }),
      ).toBeVisible();
    });

    test('failed search and recovery keep the same focused field and query', async ({ page }) => {
      let fail = false;
      await page.route('**/api/statistics', (route) =>
        fail
          ? route.fulfill({ status: 503, json: { error: 'unavailable' } })
          : route.fulfill({ json: catalogueResponse(route.request().postDataJSON()) }),
      );
      await page.goto('/');
      await settleHome(page);
      const search = page.getByRole('searchbox');
      fail = true;
      await search.fill('sm');
      await advanceTime(page, 500);
      await expect(page.getByText(/could not load the session list/)).toBeVisible();
      await expect(search).toBeFocused();
      await expect(
        page.getByRole('button', { name: 'Sanitized browser smoke fixture' }),
      ).toHaveCount(0);
      fail = false;
      await page.keyboard.type('oke');
      await advanceTime(page, 500);
      await expect(search).toHaveValue('smoke');
      await expect(search).toBeFocused();
      await expect(
        page.getByRole('button', { name: 'Sanitized browser smoke fixture' }),
      ).toBeVisible();
    });
  });
}
