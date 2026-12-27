import { expect, test, type Page } from '@playwright/test';
import { catalogueHeaders, mockApi } from './mock-api';
import { catalogueResponse, report } from '../../src/lib/testing/home';

async function setup(page: Page, initial: 'pending' | 'slow' | 'ready', count = 1) {
  await mockApi(page);
  if (count > 1) {
    const sessions = Array.from({ length: count }, (_, i) => ({
      id: `item-${i}`,
      displayName: `Task ${i}`,
      fileName: `item-${i}.jsonl`,
      startedAt: null,
      modifiedAt: null,
      workingDirectory: null,
      byteSize: 1,
    }));
    await page.route('**/api/sessions', (route) =>
      route.fulfill({ headers: catalogueHeaders('"catalog-v0"'), json: { sessions } }),
    );
    await page.route('**/api/sessions/search?*', (route) =>
      route.fulfill({
        json: {
          indexed: count,
          total: count,
          truncated: false,
          results: sessions.map(({ id }) => ({
            id,
            score: 1,
            snippet: 'Find a \uE000notebook\uE001',
          })),
        },
      }),
    );
  }
  await page.clock.install();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  let state: string = initial;
  await page.route('**/api/statistics', async (route) => {
    const q = route.request().postDataJSON();
    if (state === 'slow') await gate;
    if (state === 'disabled' || state === 'calendar')
      return route.fulfill({ json: catalogueResponse(q, state, state === 'disabled') });
    if (state === 'failed') return route.fulfill({ status: 503, json: { error: 'unavailable' } });
    const r = report(q, state);
    const { sessions, chart, groups, options, figures, undated, range, selected, ...status } = r;
    if (state === 'pending')
      return route.fulfill({ json: { ...status, status: 'pending', zone: null } });
    await route.fulfill({ json: q.statusOnly ? status : r });
  });
  await page.goto('/');
  const catalogue = page.getByRole('textbox', { name: 'Search sessions' });
  const search = page.getByRole('searchbox', { name: 'Search sessions' });
  const show = page.getByRole('button', { name: 'Show sessions in selection' });
  const home = page.getByRole('region', { name: 'Home', exact: true });
  async function position() {
    const top = await page
      .getByRole('heading', { name: /^(All sessions · all dates|Sessions)$/ })
      .evaluate((el) => el.getBoundingClientRect().top + scrollY);
    // Either row can appear or disappear when switching between lists.
    const status = await home
      .locator(':scope > [role="status"]')
      .evaluate((el) => el.getBoundingClientRect().height);
    const gap = await home.evaluate((el) => parseFloat(getComputedStyle(el).rowGap));
    const undated = page.getByRole('button', { name: 'Show undated activity' });
    const extra = (await undated.isVisible())
      ? (await undated.evaluate((el) => el.parentElement!.getBoundingClientRect().height)) + gap
      : 0;
    return top - status - extra;
  }
  async function expectStablePosition(before: number) {
    // Allow one line for wrapping counts and a grid gap for heading alignment.
    const tolerance = await home.evaluate((el) => {
      const style = getComputedStyle(el);
      return parseFloat(style.lineHeight) + parseFloat(style.rowGap);
    });
    expect(Math.abs((await position()) - before)).toBeLessThan(tolerance);
  }
  return {
    catalogue,
    search,
    show,
    position,
    expectStablePosition,
    fail() {
      state = 'failed';
    },
    pending() {
      state = 'pending';
    },
    fallback(reason: 'disabled' | 'calendar') {
      state = reason;
      release();
    },
    async ready() {
      state = 'ready';
      release();
      await page.clock.fastForward(5001);
      await expect(page.getByText(/1 active session ·/)).toBeVisible();
    },
  };
}

for (const width of [1280, 390])
  test.describe(`catalogue at ${width}px`, () => {
    test.use({ viewport: { width, height: 500 } });
    for (const used of [true, false])
      test(`ready statistics ${used ? 'keep a catalogue in use' : 'replace an untouched catalogue'} below the chart`, async ({
        page,
      }) => {
        const api = await setup(page, 'pending');
        await expect(api.catalogue).toBeVisible();
        const grid = page.getByRole('grid');
        const daily = page.getByRole('button', { name: 'Daily' });
        if (used) {
          await api.catalogue.fill('smoke');
          await api.catalogue.press('ArrowDown');
          await expect(grid).toBeFocused();
        } else await daily.focus();
        await page.evaluate(() => window.scrollTo(0, 470));
        const scroll = await page.evaluate(() => scrollY);
        const y = await api.position();
        expect(y).toBeGreaterThan(600);
        await api.ready();
        await expect(used ? api.show : api.search).toBeVisible();
        await api.expectStablePosition(y);
        expect(await page.evaluate(() => scrollY)).toBe(scroll);
        if (used) {
          await expect(grid).toBeFocused();
          await expect(api.catalogue).toHaveValue('smoke');
          await api.show.press('Enter');
          await expect(api.search).toBeFocused();
          await expect(api.search).toHaveValue('smoke');
        } else {
          await expect(daily).toBeFocused();
          await expect(api.search).toHaveValue('');
        }
        await expect(api.catalogue).toHaveCount(0);
      });
    for (const reason of ['disabled', 'calendar'] as const)
      test(`a delayed ${reason} response preserves the active catalogue until an explicit switch`, async ({
        page,
      }) => {
        const api = await setup(page, 'slow');
        const browser = page.getByRole('region', { name: 'Session browser' });
        if (width === 390) await browser.getByRole('button', { name: 'Filters (0)' }).click();
        const agent = browser.getByRole('combobox', { name: 'Agent' });
        await agent.selectOption('codex');
        await api.catalogue.pressSequentially('sm');
        api.fallback(reason);
        await expect(
          page.getByText(
            reason === 'disabled'
              ? /Session figures are switched off/
              : /The reporting calendar is unavailable/,
          ),
        ).toBeVisible();
        await expect(api.catalogue).toBeFocused();
        await page.keyboard.type('oke');
        await expect(agent).toHaveValue('codex');
        await expect(api.catalogue).toHaveValue('smoke');
        await expect(api.search).toHaveCount(0);
        await page.getByRole('button', { name: /Switch to session list/ }).click();
        await expect(api.search).toHaveValue('smoke');
        await expect(api.search).toBeFocused();
      });
    test('typing through a slow first response keeps all keys in the same field', async ({
      page,
    }) => {
      const api = await setup(page, 'slow');
      await expect(api.search).toHaveCount(0);
      await api.catalogue.pressSequentially('ta');
      const scroll = await page.evaluate(() => scrollY);
      const y = await api.position();
      await api.ready();
      await api.expectStablePosition(y);
      await page.keyboard.type('sk 7');
      await expect(api.catalogue).toHaveValue('task 7');
      await expect(api.catalogue).toBeFocused();
      expect(await page.evaluate(() => scrollY)).toBe(scroll);
      await api.show.click();
      await expect(api.search).toHaveValue('task 7');
      await expect(api.search).toBeFocused();
    });
    test('scrolling alone keeps the catalogue and Back restores a prompt-only match', async ({
      page,
    }) => {
      const api = await setup(page, 'pending', 40);
      const scroller = page.locator('.scroll');
      await scroller.evaluate((el) => (el.scrollTop = 200));
      await api.ready();
      await expect(api.show).toBeVisible();
      const scroll = () => scroller.evaluate((el) => el.scrollTop);
      expect(await scroll()).toBe(200);
      await api.catalogue.fill('notebook');
      await expect(page.locator('mark')).toHaveCount(40);
      await api.catalogue.press('ArrowDown');
      const grid = page.getByRole('grid');
      await grid.press('End');
      await expect.poll(scroll).toBeGreaterThan(200);
      const before = await scroll();
      const active = await grid.getAttribute('aria-activedescendant');
      const id = await page.locator('tr.focused').getAttribute('data-session-id');
      expect(active).toContain(id);
      await grid.press('Enter');
      await expect(page.locator('.session-label')).toHaveAttribute('data-session-id', id!);
      await page.goBack();
      await expect(page.locator('mark')).toHaveCount(40);
      await expect.poll(scroll).toBe(before);
      await expect(page.locator('tr.focused')).toHaveAttribute('data-session-id', id!);
    });
    if (width === 390) {
      test('Back through date changes keeps the catalogue search', async ({ page }) => {
        const api = await setup(page, 'pending');
        await api.catalogue.fill('task 5');
        await api.ready();
        await expect(api.show).toBeVisible();
        await page.getByRole('button', { name: '30 days' }).click();
        await page.getByRole('button', { name: '7 days' }).click();
        await expect(page).toHaveURL(/period=7d/);
        await page.goBack();
        await expect(page).toHaveURL(/period=30d/);
        await expect(api.show).toBeVisible();
        await expect(api.catalogue).toHaveValue('task 5');
      });
      test('Forward and Back do not keep an untouched pending catalogue', async ({ page }) => {
        const api = await setup(page, 'ready');
        await page.getByRole('button', { name: 'Synthetic session' }).click();
        const session = page.getByRole('application', { name: 'Context River' });
        await expect(session).toBeVisible();
        api.pending();
        await page.goBack();
        await expect(api.catalogue).toBeVisible();
        await page.goForward();
        await expect(session).toBeVisible();
        await page.goBack();
        await expect(api.catalogue).toBeVisible();
        await api.ready();
        await expect(api.search).toBeVisible();
        await expect(api.show).toHaveCount(0);
      });
      test('a failed poll restores the searched selection if the catalogue is untouched', async ({
        page,
      }) => {
        const api = await setup(page, 'ready');
        await api.search.fill('task 5');
        await expect(page.getByText('1 matching session')).toBeVisible();
        const daily = page.getByRole('button', { name: 'Daily' });
        await daily.focus();
        api.fail();
        await page.clock.fastForward(5001);
        await expect(api.catalogue).toHaveValue('task 5');
        await api.ready();
        await expect(api.search).toHaveValue('task 5');
        await expect(daily).toBeFocused();
      });
      test('a slow date change keeps focus on Show sessions in selection', async ({ page }) => {
        const api = await setup(page, 'pending');
        await api.catalogue.fill('smoke');
        await api.ready();
        let release!: () => void;
        const gate = new Promise<void>((resolve) => (release = resolve));
        await page.route('**/api/statistics', async (route) => {
          await gate;
          await route.fallback();
        });
        await page.getByRole('button', { name: '30 days' }).click();
        await api.show.focus();
        await page.clock.fastForward(600);
        await expect(api.show).toBeDisabled();
        await expect(api.show).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(api.catalogue).toHaveValue('smoke');
        release();
        await expect(api.show).toBeEnabled();
        await expect(api.show).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(api.search).toHaveValue('smoke');
      });
      test('an empty focused search is not replaced', async ({ page }) => {
        const api = await setup(page, 'pending');
        await api.catalogue.focus();
        await api.ready();
        await expect(api.catalogue).toBeFocused();
        await expect(api.show).toBeVisible();
      });
    }
    test('a catalogue filter keeps the catalogue after focus leaves', async ({ page }) => {
      const api = await setup(page, 'pending');
      const catalogue = page.getByRole('region', { name: 'Session browser' });
      if (width === 390) await catalogue.getByRole('button', { name: 'Filters (0)' }).click();
      const agent = catalogue.getByRole('combobox', { name: 'Agent' });
      await agent.selectOption('codex');
      await page.getByRole('button', { name: 'Daily' }).focus();
      await api.ready();
      await expect(agent).toHaveValue('codex');
      await expect(api.show).toBeVisible();
    });
    test('a failed search and recovery keep the text and focus', async ({ page }) => {
      const api = await setup(page, 'ready');
      await expect(api.search).toBeVisible();
      const y = await api.position();
      api.fail();
      await api.search.fill('sm');
      await expect(api.catalogue).toBeFocused();
      await api.expectStablePosition(y);
      await page.keyboard.type('oke');
      await expect(api.catalogue).toHaveValue('smoke');
      await api.ready();
      await expect(api.catalogue).toBeFocused();
      await api.show.click();
      await expect(api.search).toHaveValue('smoke');
      await expect(api.search).toBeFocused();
    });
  });
