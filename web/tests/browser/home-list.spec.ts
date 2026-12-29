import { test, expect, type Page } from '@playwright/test';
import { advanceTime, settleHome, stopClock } from './home-clock';
import { catalogueHeaders, mockApi } from './mock-api';
import { catalogueResponse, report, row } from '../../src/lib/testing/home';
import type { Report, StatisticsRequest } from '../../src/lib/api/statistics';

async function setup(page: Page) {
  await mockApi(page);
  const posts: StatisticsRequest[] = [];
  let phase = 'ready';
  let edit = (r: Report, q: StatisticsRequest) => {};
  let gate: Promise<void> | undefined;
  await page.route('**/api/statistics', async (route) => {
    const q: StatisticsRequest = route.request().postDataJSON();
    const r = report(q, phase);
    if (!q.statusOnly) posts.push(q);
    const root = { ...row('root', 'Atlas parent'), matched: false, direct: null, children: 51 };
    const child = { ...row('child', 'Other project'), parent: 'root', children: 1 };
    child.metadata.project = 'Juniper';
    root.metadata.gitBranch = 'topic/' + 'x'.repeat(120);
    root.metadata.gitBranches = ['main', root.metadata.gitBranch];
    root.metadata.durationMs = 5400000;
    child.combined = { ...r.figures.details, bounds: [1.2, 1.2], calls: 2 };
    root.combined = child.combined;
    const nested = { ...row('nested', 'Nested session'), parent: 'child' };
    nested.metadata.project = null;
    nested.direct = { ...r.figures.details, bounds: [0.8, 0.8] };
    const fork = row('fork', 'Separate fork');
    const others = Array.from({ length: 49 }, (_, i) => row('s' + i, 'Other ' + i));
    const items =
      q.list?.over === 1
        ? []
        : q.list?.parent === 'child'
          ? [nested]
          : q.list?.parent === 'root'
            ? q.sessions?.offset
              ? [row('last', 'Last child')]
              : [child, ...others]
            : q.list?.text && q.list.text !== 'many'
              ? [fork]
              : q.sessions?.offset
                ? [row('final', 'Last root')]
                : [root, fork, ...others.slice(1)];
    r.sessions = {
      items,
      matches: q.list?.text || !items.length ? items.length : 102,
      total: q.list?.parent === 'child' || q.list?.text || !items.length ? items.length : 51,
    };
    if (q.list?.tree === false) {
      const individual = [{ ...child, children: 0, combined: null }, nested].filter(
        (session) => !q.list?.over || session.direct!.bounds![0] > q.list.over,
      );
      r.sessions = { items: individual, matches: individual.length, total: individual.length };
    }
    if (phase === 'loading' || phase === 'empty') {
      r.status = 'loading';
      Object.assign(r.progress, { total: 2, checked: 0 });
      if (phase === 'empty') r.sessions = { items: [], matches: 0, total: 0 };
    }
    r.index = { status: 'disabled' };
    if (phase === 'short') {
      r.index = { status: 'enabled', indexed: 9, total: 10, truncated: false };
      r.sessions = {
        items: [
          { ...fork, direct: null, read: 'pending' },
          { ...child, children: 0, direct: null, read: 'callsOnly' },
        ],
        total: 2,
        matches: 2,
      };
    }
    edit(r, q);
    if (!q.statusOnly) await gate;
    if (q.sessions?.offset && q.sessions.offset >= r.sessions.total)
      return route.fulfill({ status: 400, json: { error: 'invalidPage' } });
    const { sessions, chart, groups, options, figures, undated, range, selected, ...status } = r;
    await route.fulfill({ json: q.statusOnly ? status : r });
  });
  await page.goto('/#/home?period=30d&project=p7k2');
  await expect(page.getByText('Atlas parent')).toBeVisible();
  return {
    posts,
    advance: (s: string) => (phase = s),
    change: (next: typeof edit) => (edit = next),
    /** Holds every report until the returned function is called. Status checks still answer. */
    delay() {
      let release!: () => void;
      gate = new Promise<void>((resolve) => (release = resolve));
      return () => {
        gate = undefined;
        release();
      };
    },
  };
}
for (const width of [1280, 390]) {
  test(`grouped promoted titles keep their arrows and identify missing parents at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const { change } = await setup(page);
    const prompt = 'Check the orchard report for missing apple and pear harvests. '
      .repeat(4)
      .trim();
    change(({ sessions }) => {
      for (const { id, metadata } of sessions.items) {
        if (id === 'root' || id === 'child' || id === 'fork') {
          Object.assign(metadata, {
            agent: 'claude-code',
            isChild: id !== 'root',
            title: id === 'root' ? 'Atlas · test0001' : `Subagent · ${id}`,
            fallbackId: id === 'root' ? 'test0001' : id,
            firstPrompt: id === 'fork' ? 'Count pears' : prompt,
            gitBranch: null,
            gitBranches: [],
          });
        }
      }
    });
    await page.getByRole('searchbox').fill('many');
    const root = page.locator('tr[data-session="root"]');
    const child = page.locator('tr[data-session="child"]');
    const orphan = page.locator('tr[data-session="fork"]');
    await root.getByRole('button', { name: `Show 51 children of ${prompt}` }).click();
    for (const row of [root, child]) {
      const button = row.getByRole('button', { name: prompt, exact: true });
      await expect(button).toBeVisible();
      const arrow = (await row.locator('.expand').boundingBox())!;
      const title = (await button.boundingBox())!;
      expect(title.x).toBeGreaterThanOrEqual(arrow.x + arrow.width);
      expect(Math.abs(title.y - arrow.y)).toBeLessThan(1);
      const lineHeight = await button.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
      expect(title.height).toBeCloseTo(2 * lineHeight, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(orphan.locator('.title')).toHaveText('Count pears');
    await expect(orphan).toContainText('Parent unavailable');
    await expect(child).not.toContainText('Parent unavailable');
    await child.locator('.expand').click();
    await expect(page.getByText('Nested session')).toBeVisible();
  });
  test(`clearing a shared filter and search removes actionable results immediately at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const { delay, posts } = await setup(page);
    const search = page.getByRole('searchbox');
    await search.fill('fork');
    await expect(page.getByText('1 matching session', { exact: true })).toBeVisible();
    const before = posts.length;
    const length = await page.evaluate(() => history.length);
    const release = delay();
    try {
      const remaining = await page
        .getByRole('button', { name: 'Clear all filters' })
        .evaluate(async (button: HTMLButtonElement) => {
          button.click();
          await Promise.resolve();
          return document.querySelectorAll('tr.entry').length;
        });
      expect(remaining).toBe(0);
      await expect(search).toBeFocused();
      await search.press('ArrowDown');
      await expect(search).toBeFocused();
    } finally {
      release();
    }
    await expect(page.getByText('Atlas parent')).toBeVisible();
    expect(posts.slice(before).filter((q) => q.list)).toHaveLength(1);
    expect(await page.evaluate(() => history.length)).toBe(length + 1);
    await page.goBack();
    await expect(search).toHaveValue('fork');
    await expect(page).toHaveURL(/project=p7k2/);
  });
  test(`clear search and shared and list filters without changing dates at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const { posts } = await setup(page);
    const changed = page.getByLabel('Last changed', { exact: true });
    await changed.selectOption('90');
    await expect(changed).toHaveValue('90');
    await page.getByLabel('Session cost').selectOption('1');
    const search = page.getByRole('searchbox');
    await search.fill('missing');
    await expect(page.getByText('No sessions match this search and these filters.')).toBeVisible();
    await expect(page.getByText('3 active filters')).toBeVisible();
    const before = posts[posts.length - 1];
    expect(Date.now() - Date.parse(before.list!.since!)).toBeCloseTo(90 * 86400000, -5);
    await page.getByRole('button', { name: 'Clear all filters' }).press('Enter');
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(changed).toHaveValue('');
    await expect(page.getByText('Atlas parent')).toBeVisible();
    const after = [...posts].reverse().find((q) => q.list)!;
    expect(after.project).toBeUndefined();
    expect(after.period).toBe('30d');
    expect(after.list).toEqual({ text: '', sort: 'changed', ascending: false, tree: true });
  });
  test(`individual children show only their own matching figures at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const { posts, change } = await setup(page);
    change((report, q) => {
      if (q.list?.tree === false && report.sessions.items.length) {
        const orphan = report.sessions.items[1];
        orphan.parent = null;
        orphan.metadata.isChild = true;
      }
    });
    const mode = page.getByLabel('Child sessions', { exact: true });
    await page.getByLabel('Show 51 children of Atlas parent').click();
    await expect(page.getByText('Other project')).toBeVisible();
    await mode.selectOption('individual');
    await expect(page.getByText('2 matching sessions', { exact: true })).toBeVisible();
    const rows = page.locator('tr.entry');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('Parent: root');
    await expect(rows.nth(0)).toContainText('$0.40');
    await expect(rows.nth(1)).toContainText('Parent unavailable');
    await expect(rows.nth(1)).toContainText('$0.80');
    await expect(rows.locator('.expand')).toHaveCount(0);
    await page.getByLabel('Session cost').selectOption('1');
    await expect(page.getByText('0 matching sessions')).toBeVisible();
    expect(posts[posts.length - 1]?.list).toMatchObject({ tree: false, over: 1 });
    await page.getByLabel('Session cost').selectOption('');
    await mode.selectOption('grouped');
    await expect(page.getByText('$1.20')).toBeVisible();
    await expect(page.getByText('Other project')).toHaveCount(0);
    expect(posts.filter((q) => q.list?.parent)).toHaveLength(1);
  });
  test(`Japanese composition commits once on the title or search field at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await setup(page);
    const search = page.getByRole('searchbox');
    await search.press('ArrowDown');
    const root = page.getByRole('button', { name: 'Atlas parent', exact: true });
    await root.dispatchEvent('compositionstart', { data: '' });
    await expect(search).toBeFocused();
    await root.evaluate((button) =>
      button.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '日本' })),
    );
    await expect(search).toHaveValue('日本');
    await expect(page.getByText('1 matching session', { exact: true })).toBeVisible();
    await search.press('ArrowDown');
    const title = page.getByRole('button', { name: 'Separate fork', exact: true });
    await title.dispatchEvent('compositionstart', { data: '' });
    await expect(search).toBeFocused();
    await search.evaluate((input: HTMLInputElement) => input.setSelectionRange(2, 2));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.imeSetComposition', { text: 'ご', selectionStart: 1, selectionEnd: 1 });
    await cdp.send('Input.insertText', { text: '語' });
    await expect(search).toHaveValue('日本語');
    await expect(title).toBeVisible();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('日本語');
  });
  test(`navigate visible titles and type back into search at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await setup(page);
    const search = page.getByRole('searchbox');
    const root = page.getByRole('button', { name: 'Atlas parent', exact: true });
    const disclosure = page.getByLabel('Show 51 children of Atlas parent');
    await disclosure.press('Enter');
    await expect(page.getByText('Other project')).toBeVisible();
    await disclosure.press('a');
    await expect(disclosure).toBeFocused();
    await search.press('ArrowDown');
    await expect(root).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByText('Other project', { exact: true })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('button.title').last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(root).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(search).toBeFocused();
    await search.press('ArrowDown');
    await root.press('Control+a');
    await expect(root).toBeFocused();
    await root.dispatchEvent('keydown', { key: 'Process', isComposing: true });
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('');
    await search.press('ArrowDown');
    await page.keyboard.type('fork');
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('fork');
    await expect(page.getByText('Atlas parent')).toHaveCount(0);
    await expect(page.getByText('Separate fork')).toBeVisible();
    await search.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page).not.toHaveURL(/#\/home/);
  });
}

test.describe('Home branch history', () => {
  test.use({ hasTouch: true });
  for (const width of [1280, 390]) {
    test(`disclosure and duration states at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const { change } = await setup(page);
      change((report) => {
        const [root, fork, pending, unknown] = report.sessions!.items;
        root.metadata.gitBranches = Array.from({ length: 20 }, (_, i) => `topic-${i}`);
        root.metadata.moreBranches = 3;
        fork.metadata.durationMs = 0;
        fork.metadata.gitBranch = 'main';
        fork.metadata.gitBranches = ['main'];
        pending.read = 'pending';
        unknown.read = 'unavailable';
      });
      await page.getByLabel('Sort by').selectOption('duration');
      for (const [id, value] of [
        ['fork', '0 min'],
        ['s1', 'Pending'],
        ['s2', 'Unknown'],
      ]) {
        const row = page.locator(`[data-session="${id}"]`);
        await expect(
          width === 390 ? row.locator('.mobile') : row.locator('td').nth(2),
        ).toContainText(value);
      }
      await expect(page.locator('[data-session="fork"] details')).toHaveCount(0);
      const root = page.locator('[data-session="root"]');
      const summary = root.getByLabel('Branch history for Atlas parent');
      await summary.press('Enter');
      await expect(summary).toBeFocused();
      await expect(root.getByRole('listitem')).toHaveCount(20);
      await expect(root.getByText('+3 more')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await summary.press('Space');
      await expect(root.getByText('+3 more')).toBeHidden();
      await expect(summary).toBeFocused();
      await summary.tap();
      await root.getByText('topic-19', { exact: true }).tap();
      await expect(root.getByText('+3 more')).toBeVisible();
      await summary.tap();
      await expect(root.getByText('+3 more')).toBeHidden();
      await expect(page).toHaveURL(/#\/home/);
    });
  }
});

test('Home sends all session sorts to the server and keeps keyboard focus', async ({ page }) => {
  const { posts } = await setup(page);
  const menu = page.getByLabel('Sort by');
  await menu.focus();
  await expect(menu.locator('option')).toHaveCount(11);
  for (const sort of [
    'title',
    'project',
    'agent',
    'model',
    'started',
    'size',
    'calls',
    'peak',
    'cost',
    'changed',
    'duration',
  ]) {
    await menu.selectOption(sort);
    const ascending = ['title', 'project', 'agent', 'model'].includes(sort);
    await expect.poll(() => posts[posts.length - 1]?.list).toMatchObject({ sort, ascending });
    await expect(menu).toBeFocused();
  }
  const header = page.getByRole('columnheader', { name: /Duration/ });
  await expect(header).toHaveAttribute('aria-sort', 'descending');
  await header.getByRole('button').press('Enter');
  await expect
    .poll(() => posts[posts.length - 1]?.list)
    .toMatchObject({ sort: 'duration', ascending: true });
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
  await expect(header.getByRole('button')).toBeFocused();
});

for (const width of [1280, 390])
  test(`Home lists matching branches and pages children by keyboard at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    const { posts } = await setup(page);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(page.getByRole('button', { name: /^Session:/ })).toHaveCount(0);
    await button('Next sessions').press('Enter');
    await expect(button('Last root')).toBeVisible();
    await expect(button('Last root')).toBeFocused();
    await button('Previous sessions').press('Enter');
    await expect(button('Atlas parent')).toBeFocused();
    const branch = button('Show 51 children of Atlas parent');
    const root = page.getByRole('row').filter({ hasText: 'Atlas parent' });
    await expect(root).toContainText('Navigation only');
    await expect(root).toContainText('topic/');
    await expect(root.getByText('1.5 h', { exact: true })).toBeVisible({ visible: width > 760 });
    await expect(root.getByText(/Duration 1\.5 h/)).toBeVisible({ visible: width <= 760 });
    await expect(page.getByLabel('Sort by').locator('option')).toHaveCount(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(root).toContainText('$1.20');
    await branch.press('Enter');
    await expect(root).not.toContainText('$1.20');
    await expect(page.getByText(/Juniper · Pi/)).toBeVisible();
    await button('Show 1 child of Other project').press('Space');
    await expect(page.getByText(/No project · Pi/)).toBeVisible();
    await expect(page.getByText(/\$0\.80/)).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: 'Other project' })).toContainText('$0.40');
    await expect(page.getByText('$1.20')).toHaveCount(0);
    await button('Next children').press('Enter');
    await expect(button('Last child')).toBeVisible();
    await expect(button('Last child')).toBeFocused();
    await expect(button('Last child')).toBeInViewport();
    await button('Previous children').press('Space');
    await expect(button('Other project')).toBeFocused();
    await expect(button('Nested session')).toBeVisible();
    await page.getByLabel('Session cost').selectOption('1');
    await expect(page.getByText('0 matching sessions')).toBeVisible();
    await page.getByLabel('Session cost').selectOption('');
    await expect(branch).toBeVisible();
    await page.getByLabel('Last changed', { exact: true }).selectOption('today');
    await expect(branch).toBeVisible();
    if (width === 390) await page.getByLabel('Sort by').selectOption('calls');
    else {
      await button('Calls').press('Enter');
      await expect(button('Calls ↓')).toBeFocused();
    }
    await expect(branch).toBeVisible();
    const search = page.getByRole('searchbox');
    await search.fill('fork');
    await expect(page.getByText('1 matching session')).toBeVisible();
    await expect(button('Separate fork')).toBeVisible();
    await expect(branch).toHaveCount(0);
    for (const q of posts.slice(1)) {
      expect(q.chart?.limit).toBe(0);
      expect(q.groups?.limit).toBe(0);
    }
    expect(posts[posts.length - 1]?.list).toMatchObject({
      sort: 'calls',
      changedToday: true,
      text: 'fork',
    });
    const project = page.getByRole('combobox', { name: 'Project', exact: true });
    await project.press('a');
    await expect(project).toHaveValue('');
    await expect(button('Separate fork')).toBeVisible();
    expect(posts[posts.length - 1]?.project).toBeUndefined();
    expect(posts[posts.length - 1]?.period).toBe('30d');
    await expect(search).toHaveValue('fork');
    await button('Clear search').press('Enter');
    await expect(search).toBeFocused();
    await expect(branch).toBeVisible();
  });
for (const width of [1280, 390])
  test(`Home keeps controls in place during delayed reports at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await stopClock(page);
    const { advance } = await setup(page);
    const home = page.getByRole('region', { name: 'Home' });
    const card = home.getByRole('button', { name: /^Tokens/ });
    const group = home.getByLabel('Group by');
    const agent = home.getByRole('combobox', { name: 'Agent', exact: true });
    const undated = home.getByRole('button', { name: /^(Show|Clear) undated activity/ });
    async function delayed(
      control: typeof card,
      action: () => Promise<unknown>,
      figures: 'Loading' | '305' = 'Loading',
    ) {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      await page.route('**/api/statistics', async (route) => {
        const q = route.request().postDataJSON();
        if (!q.statusOnly && !q.choices) await gate;
        await route.fallback();
      });
      await control.focus();
      await control.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 100));
      const top = () => control.evaluate((el) => el.getBoundingClientRect().top);
      const before = await top();
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
      const request = page.waitForRequest(
        (r) =>
          r.url().endsWith('/api/statistics') &&
          !r.postDataJSON().statusOnly &&
          !r.postDataJSON().choices,
      );
      await action();
      await request;
      if (control === card) await expect(card).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('region', { name: 'Breakdown' })).toHaveAttribute(
        'aria-busy',
        'true',
      );
      await page.clock.runFor(499);
      await expect(card).toContainText('305');
      await page.clock.runFor(1);
      await expect(card).toContainText(figures);
      await expect(control).toBeFocused();
      if (control !== undated) expect(await top()).toBe(before);
      release();
      await settleHome(page);
      if (control === card)
        await expect(page.getByRole('region', { name: /^Tokens/ })).toHaveAttribute(
          'aria-busy',
          'false',
        );
      await expect(card).toContainText('305');
      await expect(control).toBeFocused();
      if (control !== undated) expect(await top()).toBe(before);
    }
    // A new metric or grouping leaves the figures alone.
    await delayed(card, () => page.keyboard.press('Enter'), '305');
    await delayed(group, () => group.selectOption('model'), '305');
    await delayed(agent, () => agent.selectOption('p7k2'));
    await delayed(undated, () => page.keyboard.press('Enter'));
    await expect(undated).toHaveText('Clear undated activity');
    await delayed(undated, () => page.keyboard.press('Enter'));
    await expect(undated).toHaveText('Show undated activity');
    await home.locator('summary').filter({ hasText: 'Coverage & dates' }).click();
    await home.locator('summary').filter({ hasText: 'Undated activity' }).click();
    advance('next');
    // Five held changes have used 500 ms each. The first poll is due at five seconds.
    await delayed(group, () => page.clock.runFor(2500), '305');
  });

for (const control of [
  'Atlas parent',
  'Show 51 children of Atlas parent',
  'Next sessions',
  'Daily',
]) {
  test(`failed poll restores focus only for removed controls: ${control}`, async ({ page }) => {
    await stopClock(page);
    await setup(page);
    const target = page.getByRole('button', { name: control, exact: true });
    await target.focus();
    await expect(target).toBeFocused();
    await page.route('**/api/statistics', (route) =>
      route.fulfill({ status: 503, json: { error: 'unavailable' } }),
    );
    await advanceTime(page, 5000);
    await expect(page.getByText(/could not load the session list/)).toBeVisible();
    await expect(page.getByText('Atlas parent')).toHaveCount(0);
    await expect(control === 'Daily' ? target : page.getByRole('searchbox')).toBeFocused();
  });
}

test('Back restores an editable oversized search without repeating rejected requests', async ({
  page,
}) => {
  await stopClock(page);
  await setup(page);
  const text = 'x'.repeat(17_000);
  let rejected = 0;
  await page.route('**/api/statistics', (route) => {
    if ((route.request().postDataBuffer()?.length ?? 0) <= 16 * 1024) return route.fallback();
    rejected++;
    return route.fulfill({ status: 413, json: { error: 'tooLarge' } });
  });
  const search = page.getByRole('searchbox');
  await search.fill(text);
  await settleHome(page);
  const error = page.getByText(/request is too large/);
  await expect(error).toBeVisible();
  await page.getByRole('button', { name: '7 days' }).click();
  await settleHome(page);
  await page.goBack();
  await settleHome(page);
  await expect(error).toBeVisible();
  await expect(search).toHaveCount(1);
  await expect(search).toHaveValue(text);
  await expect(page.locator('tr.entry')).toHaveCount(0);
  const before = rejected;
  await page.getByRole('button', { name: 'Retry statistics' }).click();
  await advanceTime(page, 11000);
  expect(rejected).toBe(before);
  await expect(page.locator('tr.entry')).toHaveCount(0);
  await search.fill('fork');
  await expect(page.getByText('Separate fork')).toBeVisible();
  await expect(error).toHaveCount(0);
});

test('prompt matches are text, disappear on a new search and leave the first prompt intact', async ({
  page,
}) => {
  const { change, delay } = await setup(page);
  change((r, q) => {
    if (q.list?.text === 'apple') {
      r.index = { status: 'enabled', indexed: 1, total: 1, truncated: false };
      const match = r.sessions.items[0];
      match.metadata.firstPrompt = '### Plan the orchard';
      match.promptMatch = true;
      match.promptSnippet = '<img src=x> \uE000Apple\uE001 and \uE000apple\uE001';
    } else if (q.list?.text === '123') {
      r.sessions.items[0].metadata.firstPrompt = '#123';
    } else if (q.list?.text) {
      r.index = { status: 'unavailable' };
      r.sessions = { items: [], matches: 0, total: 0 };
    }
  });
  const search = page.getByRole('searchbox');
  await search.fill('apple');
  const snippet = page.locator('.prompt-snippet');
  await expect(snippet.locator('mark')).toHaveText(['Apple', 'apple']);
  await expect(snippet).toHaveText('<img src=x> Apple and apple');
  await expect(snippet.locator('img')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Separate fork', exact: true }),
  ).toHaveAccessibleDescription('<img src=x> Apple and apple');
  await expect(page.locator('.first-prompt')).toHaveText('Plan the orchard');
  const release = delay();
  await search.fill('missing');
  await expect(snippet).toHaveCount(0);
  await expect(page.getByText(/No sessions match/)).toHaveCount(0);
  release();
  await expect(page.getByText(/Prompt search is unavailable/)).toBeVisible();
  await expect(page.getByText('No sessions match this search and these filters.')).toBeVisible();
  await search.fill('123');
  await expect(page.locator('.first-prompt')).toHaveText('#123');
  await search.clear();
  await expect(page.getByText('Atlas parent')).toBeVisible();
  await expect(page.getByText(/Prompt search is/)).toHaveCount(0);
});

test('empty search results wait for indexing and explain the prompt limit', async ({ page }) => {
  const { change } = await setup(page);
  change((r, q) => {
    const partial = q.list?.text === 'partial';
    r.index = { status: 'enabled', indexed: partial ? 100 : 300, total: 300, truncated: !partial };
    r.sessions = { items: [], total: 0, matches: 0 };
  });
  const search = page.getByRole('searchbox');
  await search.fill('partial');
  await expect(
    page.getByRole('status').filter({ hasText: 'Prompt index: 100 of 300' }),
  ).toBeVisible();
  await expect(page.getByText(/No sessions match/)).toHaveCount(0);
  await search.fill('capped');
  await expect(
    page.getByText(
      'None of the catalogue results or the first 200 prompt matches fit these filters.',
    ),
  ).toBeVisible();
  await expect(page.getByText('No sessions match this search.')).toHaveCount(0);
});

test('complete statistics release height while the prompt index catches up', async ({ page }) => {
  await page.clock.install();
  const { advance } = await setup(page);
  await page.getByLabel('Sessions to show').selectOption('all');
  await page.getByRole('searchbox').fill('many');
  await expect(page.getByText('Atlas parent')).toBeVisible();
  const panel = page.getByRole('region', { name: 'Home' });
  const height = await panel.evaluate((el) => el.clientHeight);
  advance('short');
  await page.clock.fastForward(5001);
  await expect(page.getByText('Figures pending')).toBeVisible();
  await expect(page.getByText('No matching calls')).toBeVisible();
  await expect(page.getByText(/Prompt index: 9/)).toBeVisible();
  expect(await panel.evaluate((el) => el.clientHeight)).toBeLessThan(height);
});

test('wheel input during child paging cancels the focus move', async ({ page }) => {
  await setup(page);
  await page.getByLabel('Show 51 children of Atlas parent').click();
  const next = page.getByRole('button', { name: 'Next children' });
  await next.focus();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/statistics', async (route) => {
    if (route.request().postDataJSON().sessions?.offset) await gate;
    await route.fallback();
  });
  await page.keyboard.press('Space');
  await expect(page.getByText('Loading children…')).toBeVisible();
  await page.evaluate(() => scrollTo(0, 1000));
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  const y = await page.evaluate(() => scrollY);
  release();
  const last = page.getByRole('button', { name: 'Last child' });
  await expect(last).toBeVisible();
  await expect(last).not.toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

test('an empty page cannot take focus on the next publication', async ({ page }) => {
  await page.clock.install();
  const { advance } = await setup(page);
  await page.route(
    '**/api/statistics',
    (route) => {
      const q = route.request().postDataJSON();
      const result = report(q, 'ready');
      result.sessions = { items: [], total: 0, matches: 0 };
      return route.fulfill({ json: result });
    },
    { times: 1 },
  );
  await page.getByRole('button', { name: 'Next sessions' }).press('Enter');
  await expect(page.getByText('0 matching sessions')).toBeVisible();
  advance('updated');
  await page.clock.fastForward(5001);
  const last = page.getByRole('button', { name: 'Last root', exact: true });
  await expect(last).toBeVisible();
  await expect(last).not.toBeFocused();
});

test('refresh restores the focused row without moving the viewport', async ({ page }) => {
  await page.clock.install();
  const { advance } = await setup(page);
  const title = page.getByRole('button', { name: 'Separate fork' });
  await title.focus();
  await page.evaluate(() => scrollTo(0, 1000));
  const published = page.waitForResponse(
    (r) => r.url().endsWith('/api/statistics') && !r.request().postDataJSON().statusOnly,
  );
  advance('updated');
  await page.clock.fastForward(5001);
  await published;
  await expect(page.getByRole('region', { name: 'Sessions' })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(title).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(1000);
});

test('pending startup never shows unrelated sessions for an unresolved reference', async ({
  page,
}) => {
  await mockApi(page);
  await stopClock(page);
  const { sessions, chart, groups, options, figures, undated, range, selected, ...status } =
    report();
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let missing = false;
  await page.route('**/api/statistics', async (route) => {
    await gate;
    if (missing && !route.request().postDataJSON().statusOnly)
      await route.fulfill({ status: 400, json: { error: 'unknownReference' } });
    else {
      const progress = { ...status.progress, total: 2, checked: 0 };
      await route.fulfill({ json: { ...status, progress, status: 'pending', zone: null } });
    }
  });
  const first = page.waitForRequest('**/api/statistics');
  await page.goto('/#/home?project=p7k2');
  await first;
  await page.clock.runFor(500);
  const reading = page
    .getByRole('region', { name: 'Home', exact: true })
    .getByRole('status')
    .filter({ hasText: /^Reading sessions$/ });
  await expect(reading).toBeVisible();
  await expect(page.getByLabel('Search sessions')).toHaveCount(0);
  release();
  await advanceTime(page, 1000);
  await expect(page.getByTestId('live-status')).not.toHaveText(/^Reading sessions:/);
  await advanceTime(page, 1000);
  await expect(page.getByTestId('live-status')).toHaveText(/^Reading sessions:/);
  await expect(reading).toBeVisible();
  missing = true;
  status.revision = 'next';
  await advanceTime(page, 2500);
  await expect(page.getByText(/selected group is unavailable/)).toBeVisible();
  await expect(reading).toHaveCount(0);
  await expect(page.getByLabel('Search sessions')).toHaveCount(0);
});

test('following a child starts at the top and leaves scroll history intact', async ({ page }) => {
  await mockApi(page);
  const parent = {
    id: 'browser-smoke',
    displayName: 'Parent',
    fileName: 'parent.jsonl',
    startedAt: null,
    modifiedAt: null,
    byteSize: 1,
  };
  await page.route('**/api/sessions', (route) =>
    route.fulfill({
      headers: catalogueHeaders('"catalog-v0"'),
      json: {
        sessions: [
          parent,
          { ...parent, id: 'child', displayName: 'Child', parentReference: parent.id },
        ],
      },
    }),
  );
  await page.setViewportSize({ width: 1000, height: 500 });
  await page.goto('/#/session/browser-smoke');
  await page.getByText('1 child session', { exact: true }).click();
  const link = page.locator('a[href="#/session/child"]');
  await link.focus();
  await page.evaluate(() => scrollTo(0, 156));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/session\/child/);
  await expect(page.getByText('Child session of Parent')).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.evaluate(() => scrollTo(0, 98));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(98);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(156);
  await page.goForward();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(98);
});

test('refresh keeps height with an expanded descendant hidden by its parent', async ({ page }) => {
  await stopClock(page);
  const { advance } = await setup(page);
  const parent = page.getByLabel('Show 51 children of Atlas parent');
  await parent.click();
  await page.getByLabel('Show 1 child of Other project').click();
  await expect(page.getByText('Nested session')).toBeVisible();
  await parent.click();
  advance('loading');
  await advanceTime(page, 5000);
  await advanceTime(page, 1000);
  await expect(page.getByTestId('live-status')).not.toHaveText(/^Reading sessions:/);
  await advanceTime(page, 1000);
  await expect(page.getByTestId('live-status')).toHaveText(/^Reading sessions:/);
  await page.evaluate(() => scrollTo(0, 1300));
  advance('empty');
  await advanceTime(page, 3000);
  await expect(page.getByText('0 matching sessions')).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(1300);
  advance('complete');
  await advanceTime(page, 5000);
  await expect(parent).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(1300);
});
test('statistics opt-out keeps catalogue search and opens the full viewer without prompt requests', async ({
  page,
}) => {
  await mockApi(page);
  await page.clock.install();
  const searches: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/sessions/search')) searches.push(r.url());
  });
  let revision = 'off';
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: catalogueResponse(route.request().postDataJSON(), revision) }),
  );
  await page.goto('/#/home');
  const search = page.getByLabel('Search sessions');
  await search.fill('nonexistent');
  const title = page.getByText('Sanitized browser smoke fixture', { exact: true });
  await expect(title).toHaveCount(0);
  await search.fill('Sanitized');
  revision = 'off2';
  const refreshed = page.waitForResponse(
    (r) => r.url().endsWith('/statistics') && !r.request().postDataJSON().statusOnly,
  );
  await page.clock.fastForward(5001);
  await refreshed;
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Sanitized');
  await title.click();
  await expect(page.getByRole('heading', { name: 'Context River' })).toBeVisible();
  expect(searches).toEqual([]);
});

/** Publishes new statistics and waits until the list shows them. */
async function refresh(page: Page, api: Awaited<ReturnType<typeof setup>>, revision = 'next') {
  const published = page.waitForResponse(
    (r) => r.url().endsWith('/api/statistics') && !r.request().postDataJSON().statusOnly,
  );
  api.advance(revision);
  await page.clock.fastForward(5001);
  await published;
  await expect(page.getByRole('region', { name: 'Sessions' })).toHaveAttribute(
    'aria-busy',
    'false',
  );
}
/** Hold the refresh beyond the loading delay. */
async function refreshSlowly(page: Page, api: Awaited<ReturnType<typeof setup>>, revision: string) {
  api.advance(revision);
  await page.clock.fastForward(5001);
  await expect(page.getByRole('region', { name: 'Sessions' })).toHaveAttribute('aria-busy', 'true');
  await page.clock.runFor(500);
}
const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const expandRoot = 'Show 51 children of Atlas parent';

for (const kind of ['sessions', 'children'] as const)
  test(`refresh keeps focus on the ${kind} pager`, async ({ page }) => {
    await page.clock.install();
    const api = await setup(page);
    if (kind === 'children') await named(page, expandRoot).click();
    const next = named(page, `Next ${kind}`);
    const previous = named(page, `Previous ${kind}`);
    await next.focus();
    await refresh(page, api, 'one');
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(previous).toBeVisible();
    await previous.focus();
    await refresh(page, api, 'two');
    await expect(previous).toBeFocused();
  });

test('refresh moves focus from a removed pager to the nearest control', async ({ page }) => {
  await page.clock.install();
  const api = await setup(page);
  await named(page, expandRoot).click();
  await named(page, 'Next children').focus();
  api.change((r, q) => {
    if (q.list?.parent) r.sessions.total = r.sessions.items.length;
  });
  await refresh(page, api, 'one');
  await expect(named(page, expandRoot)).toBeFocused();
  await named(page, 'Next sessions').focus();
  api.change((r) => (r.sessions.total = r.sessions.items.length));
  await refresh(page, api, 'two');
  // The last row of the list. A child row has the same title.
  await expect(named(page, 'Other 48').last()).toBeFocused();
});

test('refresh moves focus from a removed expand button to its row or search', async ({ page }) => {
  await page.clock.install();
  const api = await setup(page);
  await named(page, expandRoot).focus();
  api.change((r) => r.sessions.items.forEach((item) => (item.children = 0)));
  await refresh(page, api, 'one');
  await expect(named(page, 'Atlas parent')).toBeFocused();
  api.change(() => {});
  await refresh(page, api, 'two');
  await named(page, expandRoot).focus();
  api.change((r) => (r.sessions.items = r.sessions.items.filter((item) => item.id !== 'root')));
  await refresh(page, api, 'three');
  await expect(page.getByRole('searchbox')).toBeFocused();
});

test('refresh does not take focus back from a user who has moved on', async ({ page }) => {
  await page.clock.install();
  const api = await setup(page);
  await named(page, 'Next sessions').focus();
  api.change((r) => (r.sessions.total = r.sessions.items.length));
  const release = api.delay();
  await refreshSlowly(page, api, 'next');
  const sort = page.getByLabel('Sessions to show');
  await sort.focus();
  release();
  await expect(named(page, 'Next sessions')).toHaveCount(0);
  await expect(sort).toBeFocused();
});

test('focus moves to search when the undated activity button disappears', async ({ page }) => {
  await page.clock.install();
  const api = await setup(page);
  const search = page.getByRole('searchbox');
  const none = (r: Report) => {
    r.undated = { ...r.undated, prompts: 0, details: { ...r.undated.details, calls: 0 } };
  };
  await named(page, 'Show undated activity').focus();
  api.change(none);
  await refresh(page, api, 'one');
  await expect(search).toBeFocused();
  await expect(named(page, 'Show undated activity')).toHaveCount(0);

  api.change(() => {});
  await refresh(page, api, 'two');
  await named(page, 'Show undated activity').click();
  const clear = named(page, 'Clear undated activity');
  api.change(none);
  await clear.focus();
  await refresh(page, api, 'three');
  await expect(clear).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(named(page, 'Show undated activity')).toHaveCount(0);
  await expect(search).toBeFocused();
});

for (const width of [390, 1280])
  test(`a slow search, sort or list filter says it is loading at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.clock.install();
    const api = await setup(page);
    const sessions = page.getByRole('region', { name: 'Sessions' });
    const count = sessions.locator('[aria-live]');
    const search = page.getByRole('searchbox');
    const places = () =>
      Promise.all(
        [search, sessions.getByLabel('Sessions to show')].map((control) =>
          control.evaluate((element) => element.getBoundingClientRect().top + scrollY),
        ),
      );
    // Record everything the live region says, to show that a quick response stays quiet.
    await count.evaluate((element) => {
      const said: string[] = [];
      Object.assign(window, { said });
      new MutationObserver(() => said.push(element.textContent!.trim())).observe(element, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
    await search.fill('fork');
    await expect(count).toHaveText('1 matching session');
    await page.clock.fastForward(1000);
    expect(await page.evaluate(() => (window as unknown as { said: string[] }).said)).not.toContain(
      'Loading sessions…',
    );

    for (const action of [
      () => search.fill('many'),
      () =>
        width === 390
          ? page.getByLabel('Sort by').selectOption('calls')
          : named(page, 'Calls').click(),
      () => page.getByLabel('Session cost').selectOption('5'),
    ]) {
      const before = await places();
      const release = api.delay();
      await action();
      await expect(count).toHaveText('');
      await page.clock.fastForward(600);
      await expect(count).toHaveText('Loading sessions…');
      expect(await places()).toEqual(before);
      release();
      await expect(count).toHaveText(/matching session/);
      expect(await places()).toEqual(before);
    }
  });

test('refresh keeps the focused session until its page disappears', async ({ page }) => {
  await stopClock(page);
  const api = await setup(page);
  const last = named(page, 'Last root');
  const first = named(page, 'Atlas parent');
  await named(page, 'Next sessions').press('Enter');
  await expect(last).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  const y = await page.evaluate(() => scrollY);
  await refresh(page, api, 'one');
  await expect(last).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);

  api.change((r) => (r.sessions = { items: [], matches: 0, total: 0 }));
  await refresh(page, api, 'two');
  await expect(page.getByRole('searchbox')).toBeFocused();

  // The empty list has no rows to wait on.
  api.change(() => {});
  api.advance('three');
  await page.clock.fastForward(5001);
  await expect(first).toBeVisible();
  await named(page, 'Next sessions').press('Enter');
  await expect(last).toBeFocused();
  const release = api.delay();
  await refreshSlowly(page, api, 'four');
  const show = page.getByLabel('Sessions to show');
  await show.focus();
  release();
  await settleHome(page);
  await expect(last).toBeVisible();
  await expect(show).toBeFocused();
});

for (const width of [390, 1280])
  test(`paging children during a refresh keeps focus and position at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.clock.install();
    const api = await setup(page);
    await named(page, expandRoot).click();
    const next = named(page, 'Next children');
    await next.focus();
    // Stop the clock, so that the refresh cannot become slow.
    await page.clock.pauseAt(Date.now() + 60_000);
    const release = api.delay();
    const count = api.posts.length;
    api.advance('next');
    await page.clock.runFor(5000);
    await expect.poll(() => api.posts.length).toBeGreaterThan(count);
    const y = await page.evaluate(() => scrollY);
    expect(y).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    release();
    await expect(page.getByRole('region', { name: 'Sessions' })).toHaveAttribute(
      'aria-busy',
      'false',
    );
    await expect(next).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(y);
  });
