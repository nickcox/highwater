import { expect, test } from '@playwright/test';
import { generation, mockApi } from './mock-api';

test.use({ hasTouch: true });

test('debounces typed prompt search and shows a highlighted match and indexing progress', async ({
  page,
}) => {
  test.skip(process.env.HIGHWATER_BROWSER_INTEGRATED === '1', 'Uses mocked prompt search.');
  await mockApi(page, undefined, {
    indexed: 412,
    truncated: false,
    total: 1880,
    results: [{ id: 'browser-smoke', score: -7.2, snippet: '…the \uE000release\uE001 notes…' }],
  });
  const sent: (string | null)[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/sessions/search') sent.push(url.searchParams.get('q'));
  });
  await page.goto('/');
  await page.getByRole('button', { name: /^Session:/ }).click();
  const search = page.getByRole('textbox', { name: 'Search sessions' });
  await expect(search).toBeFocused();
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.keyboard.type('re');
  await page.clock.runFor(100);
  await page.keyboard.type('lease');
  await expect(search).toHaveValue('release');
  await expect(page.getByText('No sessions found.')).toBeVisible();
  await page.clock.runFor(149);
  expect(sent).toEqual([]);
  await page.clock.runFor(1);
  const row = page.getByRole('row', { name: /^Sanitized browser smoke fixture/ });
  await expect(row.locator('mark')).toHaveText('release');
  await expect(row).toHaveAccessibleDescription('…the release notes…');
  await expect(page.getByText('Prompts indexed: 412 of 1,880')).toBeVisible();
  expect(sent).toEqual(['release']);
});

test('the Copilot badge leaves room for the session title at 340px', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await mockApi(page);
  await page.route('**/api/sessions', (route) =>
    route.fulfill({
      headers: {
        etag: '"catalog-v0"',
        'X-Highwater-Server-Generation': generation,
        'X-Highwater-Catalog-Revision': '0',
        'X-Highwater-Live-Updates': 'active',
      },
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
  await page.goto('/');
  const button = page.getByRole('button', { name: /Session: \[Copilot app and CLI\]/ });
  await expect(button).toHaveAttribute('title', '[Copilot app and CLI] Review the release notes');
  const label = button.locator('.session-label');
  await expect(label).toHaveText('[Copilot] Review the release notes');
  expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await button.click();
  await page.getByRole('button', { name: 'Filters (0)' }).click();
  await expect(
    page.getByRole('combobox', { name: 'Agent' }).locator('option[value="copilot"]'),
  ).toHaveText('Copilot app and CLI');
});

for (const width of [320, 500, 1280]) {
  test(`session browser filters, sorts and closes at ${width}px`, async ({ page }) => {
    test.skip(process.env.HIGHWATER_BROWSER_INTEGRATED === '1', 'Uses a mocked catalogue.');
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await mockApi(page);
    await page.goto('/');
    const browse = page.getByRole('button', { name: /^Session:/ });
    await browse.click();
    const search = page.getByRole('textbox', { name: 'Search sessions' });
    await expect(search).toBeFocused();
    const table = page.getByRole('grid', { name: 'Sessions' });
    await expect(table).toBeVisible();
    if (width === 320) {
      const overflows = await table.evaluate((el) => {
        const scroller = el.parentElement!;
        return scroller.scrollWidth > scroller.clientWidth;
      });
      expect(overflows).toBe(false);
    }
    if (width === 1280) {
      const section = await page.getByRole('region', { name: 'Session browser' }).boundingBox();
      expect(section!.width).toBeGreaterThan(1100);
    }
    if (width < 510) {
      await expect(page.getByRole('combobox', { name: 'Agent' })).toBeHidden();
      await expect(page.getByRole('button', { name: 'Filters (0)' })).toBeVisible();
      await page.getByRole('combobox', { name: 'Sort by' }).selectOption('calls');
      await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('calls');
    } else {
      // The sort buttons must be in the tab order, not just clickable.
      await table.focus();
      await page.keyboard.press('Tab');
      const title = table.getByRole('button', { name: /^Title/ });
      await expect(title).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(table.getByRole('columnheader', { name: /Title/ })).toHaveAttribute(
        'aria-sort',
        'ascending',
      );
    }
    await search.fill('not-a-session');
    await expect(browse).toHaveAccessibleName(/1 filter/);
    if (width < 510) await expect(page.getByRole('button', { name: 'Filters (0)' })).toBeVisible();
    await expect(page.getByText('No sessions found.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(browse).not.toHaveAccessibleName(/filter/);
    await search.press('Escape');
    await expect(browse).toBeFocused();
    await expect(browse).toHaveAttribute('aria-expanded', 'false');
    await browse.click();
    const grid = page.getByRole('grid', { name: 'Sessions' });
    if (width === 500)
      await expect(grid.getByRole('columnheader', { name: 'Project' })).toBeHidden();
    if (width === 320) {
      await search.fill('sanitized');
      const row = grid.getByRole('row', { name: /^Sanitized browser smoke fixture/ });
      await expect(row).toBeInViewport({ ratio: 1 });
      await row.tap();
    } else {
      await grid.focus();
      await grid.press('Home');
      await grid.press('Enter');
    }
    await expect(browse).toHaveAttribute('aria-expanded', 'false');
  });
}

for (const width of [500, 1280]) {
  test(`session button keyboard and filters at ${width}px`, async ({ page }) => {
    test.skip(process.env.HIGHWATER_BROWSER_INTEGRATED === '1', 'Uses a mocked catalogue.');
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);
    await page.goto('/');
    const control = page.getByRole('button', { name: /^Session:/ });
    await control.focus();
    await control.press('t');
    const search = page.getByRole('textbox', { name: 'Search sessions' });
    const grid = page.getByRole('grid', { name: 'Sessions' });
    await expect(search).toHaveValue('t');
    await expect(search).toBeFocused();
    await search.press('ArrowDown');
    await expect(grid).toBeFocused();
    await grid.press('ArrowUp');
    await expect(search).toBeFocused();
    await search.press('ArrowDown');
    await grid.press('e');
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('te');
    await page.getByRole('button', { name: 'Clear search' }).click();
    if (width === 500) await page.getByRole('button', { name: 'Filters (0)' }).click();
    await page.getByRole('combobox', { name: 'Agent' }).selectOption('codex');
    if (width === 500)
      await expect(page.getByRole('button', { name: 'Filters (1)' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    await expect(control).toHaveAccessibleName(/1 filter/);
    await expect(
      page.getByText('The open session is hidden by these filters.', { exact: false }),
    ).toBeVisible();
    await page.getByRole('checkbox', { name: 'Child sessions' }).check();
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect(page.getByRole('checkbox')).toBeChecked();
    await expect(page.getByRole('combobox', { name: 'Agent' })).toHaveValue('all');
    await search.press('ArrowDown');
    await grid.press('Enter');
    await expect(control).toBeFocused();
    await expect(control).toHaveAttribute('aria-expanded', 'false');
    await control.evaluate((el) => {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    });
    await control.evaluate((el) => {
      el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '日本' }));
    });
    await expect(search).toHaveValue('日本');
    await search.press('Escape');
    await expect(control).toBeFocused();
  });
}

for (const width of [390, 500, 1280]) {
  test(`filter controls align and search has room at ${width}px`, async ({ page }) => {
    test.skip(process.env.HIGHWATER_BROWSER_INTEGRATED === '1', 'Uses a mocked catalogue.');
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);
    await page.goto('/');
    await page.getByRole('button', { name: /^Session:/ }).click();
    const filters = page.locator('.filters');
    const search = (await page.getByRole('textbox', { name: 'Search sessions' }).boundingBox())!;
    if (width <= 500) await page.getByRole('button', { name: 'Filters (0)' }).click();
    const menus = await Promise.all(
      ['Agent', 'Project', 'Changed', 'Cost'].map((name) =>
        page.getByRole('combobox', { name, exact: true }).boundingBox(),
      ),
    );
    const checkbox = (await page.getByRole('checkbox', { name: 'Child sessions' }).boundingBox())!;
    if (width <= 540) {
      const box = (await filters.boundingBox())!;
      expect(search.x).toBeCloseTo(box.x, 0);
      expect(search.width).toBeCloseTo(box.width, 0);
      for (const menu of menus) expect(menu!.y).toBeGreaterThanOrEqual(search.y + search.height);
    } else {
      for (const menu of menus)
        expect(menu!.y + menu!.height).toBeCloseTo(search.y + search.height, 0);
      expect(checkbox.y + checkbox.height / 2).toBeCloseTo(search.y + search.height / 2, 0);
      const clear = (await filters.getByRole('button', { name: 'Clear filters' }).boundingBox())!;
      expect(clear.y + clear.height).toBeCloseTo(search.y + search.height, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

test('old saved filters do not hide the startup session and new writes contain only settings', async ({
  page,
}) => {
  test.skip(process.env.HIGHWATER_BROWSER_INTEGRATED === '1', 'Uses a mocked catalogue.');
  await mockApi(page);
  await page.addInitScript(() => {
    const key = 'highwater.sessionBrowser.v1';
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          includeChildren: true,
          sort: { key: 'title', direction: 'asc' },
          harness: 'codex',
          project: 'old project',
          changed: 'today',
          cost: 'over20',
          search: 'absent',
        }),
      );
  });
  await page.goto('/');
  const control = page.getByRole('button', { name: /^Session:/ });
  await expect(control).toHaveAttribute('data-session-id', 'browser-smoke');
  await expect(control).not.toHaveAccessibleName(/filter/);
  await control.click();
  const search = page.getByRole('textbox', { name: 'Search sessions' });
  await expect(search).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Agent' })).toHaveValue('all');
  await expect(
    page.getByText('The open session is hidden by these filters.', { exact: false }),
  ).not.toBeVisible();
  await expect(page.getByRole('columnheader', { name: /Title/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  await expect(page.getByRole('checkbox', { name: 'Child sessions' })).toBeChecked();
  await search.fill('absent');
  await expect(page.getByText('No sessions found.')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Child sessions' }).uncheck();
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem('highwater.sessionBrowser.v1')!)),
    )
    .toEqual({ version: 1, includeChildren: false, sort: { key: 'title', direction: 'asc' } });
  await page.reload();
  await expect(control).not.toHaveAccessibleName(/filter/);
  await expect(control).toHaveAttribute('data-session-id', 'browser-smoke');
  await control.click();
  await expect(search).toHaveValue('');
  await expect(page.getByRole('checkbox', { name: 'Child sessions' })).not.toBeChecked();
});
