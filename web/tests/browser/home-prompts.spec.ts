import { test, expect, type Page } from '@playwright/test';
import { advanceTime, stopClock } from './home-clock';
import { mockApi } from './mock-api';
import { catalogueResponse, report, row } from '../../src/lib/testing/home';
import type { StatisticsRequest } from '../../src/lib/api/statistics';

const long = `## Why does the orchard report ${'miss the late harvest '.repeat(8)}`.trim();

async function setup(page: Page, generated = false) {
  await mockApi(page);
  const prompts: Record<string, string> = {
    parent: long,
    child: 'Count the pears',
    same: '# Same as   the\ntitle',
    heading: '## Count apples',
    nested: '## # Apples',
    'filler-0': '   ',
  };
  let revision = 1;
  let excerpt = '';
  await page.route('**/api/statistics', async (route) => {
    const q: StatisticsRequest = route.request().postDataJSON();
    const r = report(q, `r${revision}`);
    r.catalogRevision = String(revision);
    const filler = Array.from({ length: 28 }, (_, i) => row(`filler-${i}`, `Filler ${i}`));
    const items: ReturnType<typeof row>[] = q.list?.parent
      ? [{ ...row('child', 'Child session'), parent: 'parent' }]
      : [
          { ...row('parent', 'Parent session'), children: 1 },
          row('same', 'Same as the title'),
          row('heading', '## Count apples'),
          row('nested', '# Apples'),
          row('none', 'No prompt here'),
          ...filler,
        ];
    for (const item of items) item.metadata.firstPrompt = prompts[item.id] ?? null;
    if (generated) {
      for (const { id, metadata } of items) {
        metadata.fallbackId = id;
        if (id === 'parent') {
          metadata.title = 'Atlas · test0001';
          metadata.fallbackId = 'test0001';
          metadata.gitBranch = 'main';
          metadata.gitBranches = ['topic', 'main'];
        }
        if (id === 'child') metadata.agent = 'codex';
        if (id === 'filler-1') {
          metadata.title = 'Atlas';
          metadata.fallbackId = '';
          metadata.firstPrompt = 'Count the plums';
        }
      }
    }
    if (q.list?.text) {
      r.index = { status: 'enabled', indexed: excerpt ? 33 : 32, total: 33, truncated: false };
      r.listRevision += `-${excerpt.length}`;
      if (excerpt) {
        items[0].promptMatch = true;
        items[0].promptSnippet = excerpt;
      }
    }
    r.sessions = { items, total: items.length, matches: items.length };
    const { sessions, chart, options, groups, figures, undated, selected, range, ...status } = r;
    await route.fulfill({ json: q.statusOnly ? status : r });
  });
  return {
    prompts,
    setExcerpt(text: string) {
      excerpt = text;
    },
    publish() {
      revision++;
    },
  };
}

const entry = (page: Page, id: string) => page.locator(`tr[data-session="${id}"]`);
const line = (page: Page, id: string) => entry(page, id).locator('.first-prompt');
const top = (page: Page, id: string) =>
  entry(page, id).evaluate((e) => e.getBoundingClientRect().top);

for (const width of [1280, 360])
  test(`generated titles promote distinct prompts in two lines at most at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await setup(page, true);
    await page.goto('/#/home');
    const parent = entry(page, 'parent');
    const title = long.slice(3);
    const button = parent.getByRole('button', { name: title, exact: true });
    await expect(button).toBeVisible();
    await expect(parent).toHaveAttribute('title', long);
    await expect(line(page, 'parent')).toHaveCount(0);
    await expect(parent).toContainText('Atlas · main · Pi · test0001 · A');
    await expect(button).toHaveAccessibleDescription(/test0001/);
    await expect(
      entry(page, 'filler-1').getByRole('button', { name: 'Count the plums', exact: true }),
    ).toHaveAccessibleDescription('Atlas · Pi · A');
    await expect(parent.getByLabel(`Branch history for ${title}`)).toHaveAccessibleDescription(
      /test0001/,
    );
    await expect(parent.locator('.expand')).toHaveAccessibleDescription(/test0001/);
    expect(
      await button.evaluate((e) => e.clientHeight / parseFloat(getComputedStyle(e).fontSize)),
    ).toBeLessThan(3.5);
    await parent.getByRole('button', { name: `Show 1 child of ${title}` }).click();
    await expect(entry(page, 'child').locator('button.title')).toHaveText('Count the pears');
    await expect(entry(page, 'child')).toContainText('Atlas · Codex · child');
    await expect(line(page, 'child')).toHaveCount(0);
    for (const [id, original] of [
      ['same', 'Same as the title'],
      ['none', 'No prompt here'],
      ['filler-0', 'Filler 0'],
    ]) {
      await expect(entry(page, id).locator('button.title')).toHaveText(original);
      await expect(line(page, id)).toHaveCount(0);
      await expect(entry(page, id)).not.toContainText(`Pi · ${id}`);
    }
  });

test('a late first prompt promotes the title and keeps the search description', async ({
  page,
}) => {
  const api = await setup(page, true);
  await stopClock(page);
  delete api.prompts.parent;
  api.setExcerpt('A matching session');
  await page.goto('/#/home');
  await page.getByRole('searchbox').fill('session');
  await advanceTime(page, 500);
  const button = entry(page, 'parent').locator('button.title');
  await expect(button).toHaveAccessibleName('Atlas · test0001');
  await expect(button).toHaveAccessibleDescription('A matching session');
  await button.focus();
  api.prompts.parent = 'Count apples';
  api.publish();
  await advanceTime(page, 5000);
  await expect(button).toHaveAccessibleName('Count apples');
  await expect(button).toHaveAccessibleDescription(/test0001.*A matching session/);
  await expect(button).toBeFocused();
  await expect(line(page, 'parent')).toHaveCount(0);
});

test('catalogue-only Home distinguishes missing OpenCode titles from a literal name', async ({
  page,
}) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) => {
    const response = catalogueResponse(route.request().postDataJSON());
    if ('sessions' in response && response.sessions) {
      const item = response.sessions.items[0];
      Object.assign(item.metadata, {
        title: 'Untitled session',
        agent: 'opencode',
        firstPrompt: 'Count apples',
        fallbackId: 'oc-123',
      });
      response.sessions.total = response.sessions.matches = 4;
      response.sessions.items.push(
        { ...item, id: 'blank', metadata: { ...item.metadata, title: '', fallbackId: 'oc-456' } },
        {
          ...item,
          id: 'waiting',
          metadata: { ...item.metadata, title: '   ', firstPrompt: null, fallbackId: 'oc-789' },
        },
      );
      response.sessions.items.push({
        ...item,
        id: 'named',
        metadata: { ...item.metadata, fallbackId: null },
      });
    }
    return route.fulfill({ json: response });
  });
  await page.goto('/#/home');
  await expect(entry(page, 'browser-smoke').locator('button.title')).toHaveText('Count apples');
  await expect(entry(page, 'browser-smoke')).toContainText('Atlas · OpenCode · oc-123');
  await expect(entry(page, 'blank').locator('button.title')).toHaveAccessibleName('Count apples');
  await expect(entry(page, 'blank').locator('button.title')).toHaveAccessibleDescription(/oc-456/);
  await expect(entry(page, 'waiting').locator('button.title')).toHaveAccessibleName(
    'Untitled session',
  );
  await expect(entry(page, 'named').locator('button.title')).toHaveText('Untitled session');
  await expect(line(page, 'named')).toHaveText('Count apples');
});

test('rows and child rows show a first prompt that says more than the title', async ({ page }) => {
  await setup(page);
  const listing = page.waitForRequest('**/api/sessions');
  await page.goto('/#/home');
  await listing;
  await expect(line(page, 'parent')).toHaveText(long.slice(3));
  await expect(entry(page, 'parent')).toHaveAttribute('title', long);
  await page.getByRole('button', { name: 'Show 1 child of Parent session' }).click();
  await expect(line(page, 'child')).toHaveText('Count the pears');
  await expect(entry(page, 'heading').locator('button.title')).toHaveText('## Count apples');
  await expect(entry(page, 'nested').locator('button.title')).toHaveText('# Apples');
  for (const id of ['same', 'heading', 'nested', 'none', 'filler-0']) {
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
    api.publish();
    await advanceTime(page, 5000);
    await expect(line(page, 'parent')).toHaveText('Found later');
    await expect
      .poll(async () => Math.abs((await top(page, 'filler-10')) - before))
      .toBeLessThan(1);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
    await expect(button).toBeFocused();
    await expect(line(page, 'child')).toBeVisible();
  });

for (const width of [1280, 360])
  test(`late and changing multiline excerpts preserve focus and position at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const api = await setup(page);
    await stopClock(page);
    await page.goto('/#/home');
    await page.getByRole('searchbox').fill('session');
    await expect(page.getByText(/Prompt index: 32/)).toBeVisible();
    const button = entry(page, 'filler-10').getByRole('button');
    await button.focus();
    await button.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const before = await top(page, 'filler-10');
    const snippet = entry(page, 'parent').locator('.prompt-snippet');
    for (const text of [long.slice(3), 'Shorter']) {
      api.setExcerpt(`${text} \uE000session\uE001`);
      await advanceTime(page, 5000);
      await expect(snippet).toHaveText(`${text} session`);
      if (text !== 'Shorter')
        expect(
          await snippet.evaluate(
            (e) => e.clientHeight > 2 * parseFloat(getComputedStyle(e).fontSize),
          ),
        ).toBe(true);
      await expect
        .poll(async () => Math.abs((await top(page, 'filler-10')) - before))
        .toBeLessThan(1);
      await expect(button).toBeFocused();
    }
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
