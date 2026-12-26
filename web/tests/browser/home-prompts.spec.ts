import { test, expect, type Page } from '@playwright/test';
import { advanceTime, settleHome, stopClock } from './home-clock';
import { catalogueHeaders, generation, mockApi } from './mock-api';
import { report, row } from '../../src/lib/testing/home';
import type { StatisticsRequest } from '../../src/lib/api/statistics';

const long = `## Why does the orchard report ${'miss the late harvest '.repeat(8)}`.trim();

async function setup(page: Page) {
  await mockApi(page);
  const prompts: Record<string, string> = {
    parent: long,
    child: 'Count the pears',
    same: '# Same as   the title',
  };
  // The statistics and the list each move to a revision of their own.
  const at = { statistics: 1, list: 1 };
  let listGate = Promise.resolve();
  let children = 1;
  await page.route('**/api/sessions', async (route) => {
    await listGate;
    await route.fulfill({
      headers: catalogueHeaders(`"list-${at.list}"`, at.list),
      json: {
        sessions: ['parent', 'child', 'same', 'none'].map((id) => ({
          id,
          fileName: `${id}.jsonl`,
          firstPrompt: prompts[id],
          displayName: id,
          workingDirectory: null,
          startedAt: null,
          byteSize: 1,
          modifiedAt: null,
        })),
      },
    });
  });
  await page.route('**/api/statistics', async (route) => {
    const q: StatisticsRequest = route.request().postDataJSON();
    const r = report(q, `r${at.statistics}`);
    r.generation = generation;
    r.catalogRevision = String(at.statistics);
    const filler = Array.from({ length: 30 }, (_, i) => row(`filler-${i}`, `Filler ${i}`));
    const items = q.list?.parent
      ? [{ ...row('child', 'Child session'), parent: 'parent' }]
      : [
          { ...row('parent', 'Parent session'), children },
          row('same', 'Same as the title'),
          row('none', 'No prompt here'),
          ...filler,
        ];
    r.sessions = { items, total: items.length, matches: items.length };
    const { sessions, chart, options, groups, figures, undated, selected, range, ...status } = r;
    await route.fulfill({ json: q.statusOnly ? status : r });
  });
  return {
    prompts,
    at,
    holdList() {
      let release!: () => void;
      listGate = new Promise((resolve) => (release = resolve));
      return release;
    },
    announce: () =>
      page.evaluate(
        (data) => window.dispatchEvent(new MessageEvent('mockSessionsChanged', { data })),
        JSON.stringify({ generation, revision: String(at.list) }),
      ),
  };
}

const rows = (page: Page) => page.getByRole('region', { name: 'Sessions' }).locator('tr.entry');
const entry = (page: Page, id: string) => page.locator(`tr[data-session="${id}"]`);
const line = (page: Page, id: string) => entry(page, id).locator('.first-prompt');
const top = (page: Page, id: string) =>
  entry(page, id).evaluate((e) => e.getBoundingClientRect().top);

test('rows and child rows show a first prompt that says more than the title', async ({ page }) => {
  await setup(page);
  await page.goto('/#/home');
  await expect(line(page, 'parent')).toHaveText(long.slice(3));
  await expect(entry(page, 'parent')).toHaveAttribute('title', long);
  await page.getByRole('button', { name: 'Show 1 child of Parent session' }).click();
  await expect(line(page, 'child')).toHaveText('Count the pears');
  for (const id of ['same', 'none']) {
    await expect(line(page, id)).toHaveCount(0);
    await expect(entry(page, id)).not.toHaveAttribute('title');
  }
  // The line is not part of the button that opens the session.
  await expect(
    entry(page, 'parent').getByRole('button', { name: 'Parent session', exact: true }),
  ).toBeVisible();
  const stored = await page.evaluate(() =>
    JSON.stringify([location.href, history.state, { ...localStorage }, { ...sessionStorage }]),
  );
  expect(stored).not.toMatch(/orchard|pears/i);
});

test('rows do not wait for the list, or take prompts from another revision', async ({ page }) => {
  const api = await setup(page);
  await stopClock(page);
  const release = api.holdList();
  await page.goto('/#/home');
  await expect(rows(page)).toHaveCount(33);
  await expect(page.locator('.first-prompt')).toHaveCount(0);
  api.at.list = 2;
  const listed = page.waitForResponse('**/api/sessions');
  release();
  await (await listed).finished();
  // Time for the page to have used the list, which it must not.
  await advanceTime(page, 500);
  await expect(page.locator('.first-prompt')).toHaveCount(0);
  api.at.statistics = 2;
  await advanceTime(page, 4500);
  await expect(line(page, 'parent')).toBeVisible();
});

for (const width of [1280, 360])
  test(`prompts that arrive later leave the row in use where it is at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const api = await setup(page);
    await stopClock(page);
    delete api.prompts.parent;
    await page.goto('/#/home');
    await page.getByRole('button', { name: 'Show 1 child of Parent session' }).click();
    await expect(line(page, 'child')).toBeVisible();
    const button = entry(page, 'filler-10').getByRole('button', { name: 'Filler 10' });
    await button.focus();
    await button.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const before = await top(page, 'filler-10');
    const scrolled = await page.evaluate(() => scrollY);

    // As with OpenCode, a prompt turns up in a later revision of the list.
    api.prompts.parent = 'Found later';
    api.at.list = 2;
    const listed = page.waitForResponse('**/api/sessions');
    await api.announce();
    await listed;
    await settleHome(page);
    await expect(line(page, 'child')).toBeVisible();
    api.at.statistics = 2;
    await advanceTime(page, 5000);
    await expect(line(page, 'parent')).toHaveText('Found later');
    await expect
      .poll(async () => Math.abs((await top(page, 'filler-10')) - before))
      .toBeLessThan(1);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
    await expect(button).toBeFocused();
    await expect(line(page, 'child')).toBeVisible();
  });

for (const scheme of ['light', 'dark'] as const)
  for (const width of process.env.HIGHWATER_PROMPT_SCREENSHOTS
    ? [320, 390, 1920]
    : scheme === 'light'
      ? [320, 1920]
      : [])
    test(`a long prompt stays on one line at ${width}px in the ${scheme} theme`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 800 });
      await setup(page);
      await page.goto('/#/home');
      await expect(line(page, 'parent')).toBeVisible();
      const size = await line(page, 'parent').evaluate((e) => ({
        cut: e.scrollWidth > e.clientWidth,
        height: e.clientHeight,
        lineHeight: parseFloat(getComputedStyle(e).fontSize) * 2,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      expect(size.cut).toBe(true);
      expect(size.height).toBeLessThan(size.lineHeight);
      expect(size.overflow).toBeLessThanOrEqual(0);
      const directory = process.env.HIGHWATER_PROMPT_SCREENSHOTS;
      if (directory) {
        await page.getByRole('button', { name: 'Show 1 child of Parent session' }).click();
        await expect(line(page, 'child')).toBeVisible();
        await page
          .getByRole('region', { name: 'Sessions' })
          .evaluate((e) => e.scrollIntoView({ block: 'start' }));
        await page.screenshot({ path: `${directory}/${width}-${scheme}.png` });
      }
    });
