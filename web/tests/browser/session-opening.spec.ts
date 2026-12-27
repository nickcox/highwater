import { expect, test, type Page } from '@playwright/test';
import { report } from '../../src/lib/testing/home';
import { catalogueHeaders, generation, mockApi } from './mock-api';
import { testAnalysis } from '../../src/lib/context-river/test-data';
import { toWireAnalysis } from '../../src/lib/testing/wire-analysis';

async function discoveryFailure(page: Page) {
  await mockApi(page);
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: report(route.request().postDataJSON()) }),
  );
  let offline = true;
  const requested: string[] = [];
  page.on('request', (request) => {
    const match = request.url().match(/\/api\/sessions\/([^/]+)\/analysis$/);
    if (match) requested.push(match[1]);
  });
  await page.route('**/api/sessions', (route) =>
    offline ? route.fulfill({ status: 503, body: 'offline' }) : route.fallback(),
  );
  return {
    retry: page.getByRole('button', { name: 'Retry', exact: true }),
    requested,
    recover: () => {
      offline = false;
    },
  };
}

test('Home selection survives failed discovery and Back/Forward until live recovery', async ({
  page,
}) => {
  const api = await discoveryFailure(page);
  await page.goto('/#/home');
  await expect(api.retry).toBeVisible();
  const row = page.getByRole('button', { name: 'Synthetic session' });
  await row.click();
  await expect(page).toHaveURL(/#\/session\/browser-smoke/);
  await expect(page.getByText('No sessions discovered')).toHaveCount(0);
  await expect(api.retry).toBeVisible();
  expect(api.requested).toEqual([]);
  await page.goBack();
  await expect(row).toBeVisible();
  await page.goForward();
  await expect(api.retry).toBeVisible();
  expect(api.requested).toEqual([]);
  api.recover();
  await page.evaluate(
    (generation) =>
      window.dispatchEvent(
        new MessageEvent('mockSessionsChanged', {
          data: JSON.stringify({ generation, revision: '0' }),
        }),
      ),
    generation,
  );
  await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
});

async function pendingSelection(page: Page) {
  const api = await discoveryFailure(page);
  await page.goto('/#/home');
  await expect(api.retry).toBeVisible();
  await page.getByRole('button', { name: 'Synthetic session' }).click();
  await expect(page).toHaveURL(/#\/session\/browser-smoke/);
  await page.route('**/api/sessions/other/analysis', (route) => {
    const analysis = testAnalysis();
    analysis.session.id = 'other';
    return route.fulfill({ json: toWireAnalysis(analysis), headers: { etag: '"other"' } });
  });
  return api;
}

async function catalogue(page: Page, ids: string[], revision = 0) {
  await page.route('**/api/sessions', (route) =>
    route.fulfill({
      headers: catalogueHeaders(`"catalog-v${revision}"`, revision),
      json: {
        sessions: ids.map((id) => ({
          id,
          fileName: `${id}.jsonl`,
          displayName: id,
          workingDirectory: null,
          startedAt: null,
          byteSize: 1,
          modifiedAt: null,
        })),
      },
    }),
  );
}

for (const target of ['gone', 'other']) {
  test(`Forward to ${target} waits for discovery before replacing a Home selection`, async ({
    page,
  }) => {
    const api = await pendingSelection(page);
    const hash = `#/session/${target}?view=composition&scope=atCall&call=2`;
    await page.evaluate((hash) => {
      location.hash = hash;
    }, hash);
    await page.goBack();
    await expect(page).toHaveURL(/#\/session\/browser-smoke$/);
    await page.goForward();
    await expect(page).toHaveURL((url) => url.hash === hash);
    await catalogue(page, ['first', 'other', 'browser-smoke']);
    await api.retry.click();
    const notice = page.getByText(/session in this view link is not available/);
    if (target === 'gone') {
      await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
      await expect(notice).toBeVisible();
      await expect(page.locator('#pinned-call-summary')).toHaveCount(0);
      expect(api.requested).toEqual(['browser-smoke']);
    } else {
      await expect(page.getByRole('tabpanel', { name: 'Composition' })).toBeVisible();
      await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
      await expect(notice).toHaveCount(0);
      expect(api.requested).toEqual(['other']);
    }
  });
}

test('live discovery keeps removal visible until explicit navigation', async ({ page }) => {
  const api = await pendingSelection(page);
  await catalogue(page, ['first', 'other']);
  await api.retry.click();
  const removed = page.getByText('Selected session is no longer available');
  await expect(removed).toBeVisible();
  await catalogue(page, ['first', 'other'], 1);
  const refreshed = page.waitForResponse('**/api/sessions');
  await page.evaluate(
    (generation) =>
      window.dispatchEvent(
        new MessageEvent('mockSessionsChanged', {
          data: JSON.stringify({ generation, revision: '1' }),
        }),
      ),
    generation,
  );
  await (await refreshed).finished();
  await expect(removed).toBeVisible();
  expect(api.requested).toEqual([]);
  await page.evaluate(() => {
    location.hash = '#/session/other?call=2';
  });
  await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
  expect(api.requested).toEqual(['other']);
});

test('analysis errors remain actionable after discovery recovers', async ({ page }) => {
  const api = await discoveryFailure(page);
  await page.route('**/api/sessions/**/analysis', (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto('/#/home');
  await expect(api.retry).toBeVisible();
  await page.getByRole('button', { name: 'Synthetic session' }).click();
  await expect(page).toHaveURL(/#\/session\/browser-smoke/);
  api.recover();
  await api.retry.click();
  await expect(page.getByText('Could not render this session')).toBeVisible();
  await api.retry.click();
  await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
});

test('Retry restores a direct Composition link and pinned call after discovery fails', async ({
  page,
}) => {
  const api = await discoveryFailure(page);
  await page.goto('/#/session/browser-smoke?view=composition&scope=atCall&call=3');
  await expect(api.retry).toBeVisible();
  const unavailable = page.getByText(/session in this view link is not available/);
  await expect(unavailable).toHaveCount(0);
  api.recover();
  await api.retry.click();
  await expect(page.getByRole('tabpanel', { name: 'Composition' })).toBeVisible();
  await expect(unavailable).toHaveCount(0);
  await expect(page.locator('#pinned-call-summary')).toHaveText('Pinned call 3');
});
