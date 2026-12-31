import { test, expect, type Locator } from '@playwright/test';
import { advanceTime, stopClock } from './home-clock';
import { mockApi } from './mock-api';
import { report } from '../../src/lib/testing/home';
test.use({ timezoneId: 'America/Los_Angeles' });
for (const width of [390, 1280])
  test(`Home controls at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await mockApi(page);
    await page.route('**/api/statistics', async (route) => {
      const body = route.request().postDataJSON();
      const r = structuredClone(report(body));
      r.zone = 'Australia/Sydney';
      r.range = { start: '2026-03-31', end: '2026-06-28' };
      if (body.choices === 'agent')
        r.options = {
          total: 2,
          items: [
            { name: 'pi', ref: 'p7k2' },
            { name: 'claude-code', ref: 'cc2' },
          ],
        };
      if (body.agent !== 'cc2') {
        const f = r.figures;
        f.tokens = 0;
        Object.assign(f.details, { calls: 5, failedPlaceholders: 1 });
        Object.assign(f.details.tokens, {
          missingBoth: 1,
          missingInput: 1,
          missingSecond: 1,
          sums: [0, 0],
        });
        if (body.agent) {
          f.tokens = null;
          f.details.calls = 4;
          Object.assign(f.details.tokens, { qualifying: 0, sums: null });
        }
        if (body.model) {
          f.tokens = null;
          f.details.calls = 0;
          Object.assign(f.details.tokens, {
            qualifying: 0,
            sums: null,
            missingInput: 0,
            missingBoth: 0,
            missingSecond: 0,
          });
          f.details.failedPlaceholders = 0;
        }
      }
      await route.fulfill({ json: r });
    });
    await page.goto('/#/home?granularity=weekly&interval=2026-06-02');
    const home = page.getByRole('region', { name: 'Home' });
    await expect(home).toContainText('31 Mar–28 Jun 2026');
    await expect(home).toContainText('Australia/Sydney');
    const grain = home.getByLabel('Chart granularity');
    await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Weekly');
    await home.getByRole('button', { name: 'Tokens 0' }).press('Enter');
    await home.getByLabel('Group by').selectOption('model');
    await expect(page).toHaveURL(/interval=/);
    await home.getByText('Coverage & dates', { exact: false }).first().press('Enter');
    await expect(
      home.getByText(
        'Failed attempts with placeholder counters count as model calls but do not contribute to the four metrics. Failed calls with measured usage can still contribute.',
      ),
    ).toBeVisible();
    for (const reason of [
      'Failed attempts',
      'Missing input only',
      'Missing output only',
      'Missing both',
    ])
      await expect(
        home
          .locator('dt:visible')
          .filter({ hasText: reason })
          .first()
          .locator('xpath=following-sibling::dd[1]'),
      ).toHaveText('1');
    await expect(
      home.locator('dl:visible').filter({ hasText: 'Tokens' }).locator('dd').nth(3),
    ).toHaveText('1');
    const mark = home.getByLabel('Missing measurements');
    await expect(mark).toBeVisible();
    const agent = home.getByRole('combobox', { name: 'Agent' });
    await expect(agent).toContainText('Claude Code');
    await agent.press('p');
    await expect(agent).toHaveValue('p7k2');
    await expect(home.getByRole('button', { name: 'Tokens Unknown' })).toBeVisible();
    await expect(mark).toBeVisible();
    await agent.selectOption('cc2');
    await expect(home.getByRole('button', { name: 'Tokens 305' })).toBeVisible();
    await expect(mark).toHaveCount(0);
    await agent.selectOption('');
    await home.getByRole('combobox', { name: 'Model' }).selectOption('p7k2');
    await expect(home.getByRole('button', { name: 'Tokens No activity' })).toBeVisible();
    await home.getByRole('button', { name: '7 days' }).press('Enter');
    await expect(page).not.toHaveURL(/interval=/);
    await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Weekly');
    await grain.getByRole('button', { name: 'Monthly' }).click();
    await expect(page).toHaveURL(/monthly/);
    expect(await home.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  });
test('read progress, unavailable sessions and indexing are separate from measurement coverage', async ({
  page,
}) => {
  await mockApi(page);
  await page.route('**/api/statistics', async (route) => {
    const body = route.request().postDataJSON();
    const r = report(body);
    r.status = 'loading';
    r.figures = { ...r.figures, missing: { calls: 2, prompts: 2 }, prompts: 3 };
    Object.assign(r.progress, { total: 5, checked: 3, unavailable: 1 });
    r.index = { status: 'enabled', indexed: 2, total: 5, truncated: true };
    const { sessions, chart, groups, options, figures, undated, selected, range, ...status } = r;
    await route.fulfill({ json: body.statusOnly ? status : r });
  });
  await stopClock(page);
  await page.goto('/#/home');
  const home = page.getByRole('region', { name: 'Home' });
  await home.getByLabel('Search sessions').fill('example');
  await advanceTime(page, 1000);
  await expect(page.getByTestId('live-status')).not.toHaveText(/^Reading sessions:/);
  await advanceTime(page, 1000);
  await expect(page.getByTestId('live-status')).toHaveText('Reading sessions: 3 of 5');
  await expect(home).toContainText('3 known prompts');
  await expect(home).toContainText('Unavailable sessions: 1');
  await expect(home).toContainText('Prompt index: 2 of 5 sessions');
  await expect(home).toContainText(
    'Prompt matches are limited to 200. Add more words to narrow your search.',
  );
  await expect(home.getByLabel('Missing measurements')).toHaveCount(0);
});
test('custom dates validate before clearing the interval and blocked storage lasts one visit', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked');
      },
    }),
  );
  await mockApi(page);
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: report(route.request().postDataJSON()) }),
  );
  await page.goto('/#/home?interval=2026-06-02');
  const home = page.getByRole('region', { name: 'Home' });
  const custom = home.getByRole('button', { name: 'Custom' });
  for (const key of ['Escape', 'Cancel']) {
    await custom.press('Space');
    if (key === 'Escape') await home.getByLabel('From').press(key);
    else await home.getByRole('button', { name: key }).click();
    await expect(custom).toBeFocused();
    await expect(page).toHaveURL(/interval=/);
  }
  await custom.press('Space');
  await home.getByLabel('From').fill('2026-06-03');
  await home.getByLabel('To', { exact: true }).fill('2026-06-01');
  const apply = home.getByRole('button', { name: 'Apply dates' });
  await apply.click();
  await expect(page).toHaveURL(/interval=/);
  await home.getByLabel('To', { exact: true }).fill('2026-06-05');
  await apply.click();
  await expect(page).toHaveURL(/from=2026-06-03&to=2026-06-05/);
  await expect(page).not.toHaveURL(/interval=/);
  const grain = home.getByLabel('Chart granularity');
  await grain.getByRole('button', { name: 'Monthly' }).click();
  await home.getByRole('button', { name: '30 days' }).click();
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Monthly');
  await page.goto('about:blank');
  await page.goto('/#/home');
  await expect(grain.getByRole('button', { pressed: true })).toHaveAccessibleName('Daily');
});

test('mixed cost coverage includes free calls, ranges, exclusions and undated activity', async ({
  page,
}) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) => {
    const r = report(route.request().postDataJSON());
    r.figures = {
      ...r.figures,
      cost: 6,
      details: {
        ...r.figures.details,
        calls: 7,
        bounds: [6, 7],
        recorded: { qualifying: 1, bounds: [1, 1] },
        estimated: { qualifying: 1, bounds: [2, 3] },
        apiEquivalent: { qualifying: 1, bounds: [3, 3] },
        free: 1,
        missingTime: 1,
        missingUsage: 1,
        noPrice: 1,
        tokens: { ...r.figures.details.tokens, qualifying: 7 },
        cache: { ...r.figures.details.cache, qualifying: 7 },
      },
    };
    return route.fulfill({ json: r });
  });
  await page.goto('/#/home');
  const home = page.getByRole('region', { name: 'Home' });
  await expect(home.getByRole('button', { name: /Cost .*3 unpriced calls/ })).toBeVisible();
  await expect(home.getByLabel('Missing measurements')).toBeVisible();
  await home.locator('summary').filter({ hasText: 'Coverage & dates' }).click();
  const cost = home.locator('dl:visible').filter({ hasText: 'Cost (USD)' });
  const help = cost.getByRole('button', { name: 'About Home cost' });
  await help.press('Enter');
  await expect(cost.getByRole('note')).toHaveText(
    'Costs are recorded by the agent or estimated using published provider and API rates. They do not necessarily reflect what you paid.',
  );
  await help.press('Escape');
  await expect(help).toBeFocused();
  await expect(cost.locator('dt')).toHaveCount(5);
  for (const text of [
    '$6.00 to $7.00',
    'Priced calls 4',
    'Missing time 1',
    'Missing usage 1',
    'Not priced 1',
  ])
    await expect(cost).toContainText(text);
  await home.getByText('Undated activity: 1 call, 0 prompts').click();
  await expect(home.locator('details details')).toContainText('$0.40');
});

test('saved labels outside the bundled pages survive rollover and clearing makes no choice requests', async ({
  page,
}) => {
  await page.clock.install();
  await mockApi(page);
  let revision = 1;
  const choices: string[] = [];
  const bundles: number[] = [];
  await page.route('**/api/statistics', (route) => {
    const b = route.request().postDataJSON();
    if (b.choices) choices.push(b.choices);
    const r = report(b, `r${revision}`);
    const { sessions, ...status } = r;
    if (b.statusOnly) return route.fulfill({ json: status });
    if (b.includeFilterOptions) {
      bundles.push(revision);
      expect(b.options.limit).toBe(0);
      const first = {
        total: 129,
        items: Array.from({ length: 128 }, (_, i) => ({
          ref: `a${i}`,
          name: `Choice ${revision}-${i}`,
        })),
      };
      r.filterOptions = { project: first, model: first, agent: r.options, provider: r.options };
      r.options = { total: 129, items: [] };
    }
    if (b.includeFilterOptions && b.project)
      r.selectedOptions = {
        project: { ref: b.project, name: 'Zeta' },
        model: { ref: b.model, name: 'Zebra' },
      };
    return route.fulfill({ json: r });
  });
  await page.goto('/#/home?project=last&model=lastModel');
  const project = page.getByRole('combobox', { name: 'Project', exact: true });
  const model = page.getByRole('combobox', { name: 'Model', exact: true });
  await expect(project.locator('option:checked')).toHaveText('Zeta');
  await expect(model.locator('option:checked')).toHaveText('Zebra');
  await model.focus();
  revision++;
  await page.clock.fastForward(5001);
  await expect(model).toContainText('Choice 2-0');
  await expect(model).toBeFocused();
  await expect(model.locator('option:checked')).toHaveText('Zebra');
  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await expect(project).toHaveValue('');
  await expect(model).toHaveValue('');
  await expect(page).not.toHaveURL(/project=|model=/);
  await expect.poll(() => bundles).toEqual([1, 2, 2]);
  expect(choices).toEqual([]);
});

test('More and Retry keep an oversized label across publications without another lookup', async ({
  page,
}) => {
  await page.clock.install();
  await mockApi(page);
  const offsets: number[] = [];
  const name = 'Zebra'.repeat(210);
  let revision = 1;
  await page.route('**/api/statistics', (route) => {
    const b = route.request().postDataJSON();
    const r = report(b, `r${revision}`);
    const { sessions, ...status } = r;
    if (b.statusOnly) return route.fulfill({ json: status });
    const first = {
      total: 129,
      items: Array.from({ length: 128 }, (_, i) => ({
        ref: `m${i}`,
        name: i ? `Model ${revision}-${i}` : null,
      })),
    };
    if (b.includeFilterOptions) {
      r.filterOptions = { agent: r.options, project: r.options, provider: r.options };
      // The next publication needs the byte-budget fallback for models only.
      if (!b.model || revision > 1) r.filterOptions.model = first;
      if (b.model) r.selectedOptions = { model: 128 };
    }
    if (b.choices) {
      expect(b.choices).toBe('model');
      const offset = b.options.offset;
      offsets.push(offset);
      if (offsets.length === 1)
        return route.fulfill({ status: 400, json: { error: 'invalidRequest' } });
      if (b.options.limit === 1)
        return route.fulfill({ status: 503, json: { error: 'unavailable' } });
      r.options = offset ? { total: 129, items: [{ ref: 'last', name }] } : first;
    }
    return route.fulfill({ json: r });
  });
  await page.goto('/#/home');
  const model = page.getByRole('combobox', { name: 'Model', exact: true });
  await expect(model).toContainText('Unknown model');
  await page.getByRole('button', { name: 'More models' }).click();
  await page.getByRole('button', { name: 'Retry model choices' }).click();
  await expect(model).toContainText('Zebra');
  await expect(model).toBeFocused();
  await model.selectOption('last');
  await expect(page.getByRole('button', { name: 'More models' })).toBeVisible();
  await expect(model.locator('option:checked')).toHaveText(name);
  revision++;
  await page.clock.fastForward(5001);
  await expect(model).toContainText('Model 2-1');
  await expect(model.locator('option:checked')).toHaveText(name);
  expect(
    await page.evaluate(() => JSON.stringify([history.state, location.hash, localStorage])),
  ).not.toContain('Zebra');
  expect(offsets).toEqual([128, 128, 0]);
});

for (const recovery of ['More', 'poll'])
  test(`a saved oversized project recovers via ${recovery} after a network error`, async ({
    page,
  }) => {
    await page.clock.install();
    await mockApi(page);
    const width = recovery === 'More' ? 320 : 390;
    await page.setViewportSize({ width, height: 800 });
    const name = 'Atlas'.repeat(210);
    const limits: number[] = [];
    await page.route('**/api/statistics', (route) => {
      const b = route.request().postDataJSON();
      const r = report(b);
      const { sessions, ...status } = r;
      if (b.statusOnly) return route.fulfill({ json: status });
      if (b.includeFilterOptions) {
        r.filterOptions = {
          agent: r.options,
          model: r.options,
          provider: r.options,
          project: {
            total: 129,
            items: Array.from({ length: 128 }, (_, i) => ({ ref: `p${i}`, name: `A${i}` })),
          },
        };
        r.selectedOptions = { project: 128 };
      }
      if (b.choices) {
        expect(b.choices).toBe('project');
        expect(b.options.offset).toBe(128);
        limits.push(b.options.limit);
        if (limits.length === 1) return route.abort();
        r.options = { total: 129, items: [{ ref: 'saved', name }] };
      }
      return route.fulfill({ json: r });
    });
    const failed = page.waitForEvent('requestfailed', (request) =>
      request.url().endsWith('/api/statistics'),
    );
    await page.goto('/#/home?project=saved');
    await failed;
    const project = page.getByRole('combobox', { name: 'Project', exact: true });
    const current = page.locator('nav [aria-current="page"]');
    await expect(current).toHaveText('Project');
    await expect(project.locator('option:checked')).toHaveText('Selected project');
    if (recovery === 'More') await page.getByRole('button', { name: 'More projects' }).click();
    else await page.clock.fastForward(5001);
    await expect(project.locator('option:checked')).toHaveText(name);
    await expect(current).toHaveText(name);
    const header = page.locator('header.titlebar');
    expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: 'Synthetic session', exact: true }).click();
    await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(limits).toEqual([1, recovery === 'More' ? 128 : 1]);
  });

test('focus and open disclosures survive view changes and frequent publications with stale choices', async ({
  page,
}) => {
  await page.clock.install();
  await mockApi(page);
  let revision = 1,
    roots = 0,
    choices = 0;
  await page.route('**/api/statistics', async (route) => {
    const b = route.request().postDataJSON();
    if (b.choices) {
      choices++;
      if (b.choices !== 'agent' || revision > 1)
        return route.fulfill({ status: 409, json: { error: 'staleRevision' } });
    } else if (!b.statusOnly) roots++;
    const r = report(b, `r${revision}`);
    if (b.choices === 'agent') r.options.items[0].name = 'pi';
    r.figures = {
      ...r.figures,
      tokens: revision,
      details: { ...r.figures.details, tokens: { ...r.figures.details.tokens, unavailable: 2 } },
    };
    const { sessions, ...status } = r;
    await route.fulfill({ json: b.statusOnly ? status : r });
  });
  await page.goto('/#/home');
  const home = page.getByRole('region', { name: 'Home' });
  const card = home.getByRole('button', { name: /^Tokens/ });
  const agent = home.getByRole('combobox', { name: 'Agent' });
  const custom = home.getByRole('button', { name: 'Custom' });
  await home.locator('summary').filter({ hasText: 'Coverage & dates' }).click();
  await home.locator('summary').filter({ hasText: 'Undated activity' }).click();
  async function check(focus: typeof card) {
    await expect(card).toContainText(String(revision));
    await expect(focus).toBeFocused();
    await expect(home.locator('details[open] details[open]')).toBeVisible();
    await expect(
      home
        .locator('dt:visible')
        .filter({ hasText: 'Unavailable' })
        .locator('xpath=following-sibling::dd[1]'),
    ).toHaveText('2');
  }
  await card.press('Enter');
  await check(card);
  await agent.focus();
  await agent.selectOption('p7k2');
  await check(agent);
  await custom.click();
  await home.getByRole('button', { name: 'Apply dates' }).click();
  await check(custom);
  for (revision = 2; revision <= 4; revision++) {
    await page.clock.fastForward(5001);
    await check(custom);
    // A new metric keeps the choices, so pressing the Tokens card asked for none.
    await expect.poll(() => choices).toBe((roots - 1) * 4);
    await expect(home.getByRole('button', { name: /Retry .* choices/ })).toHaveCount(0);
    await expect(agent.locator('option:checked')).toHaveText('Pi');
  }
  expect(roots).toBe(7);
  expect(choices).toBeLessThanOrEqual(7 * 4);
});

test('Escape closes custom dates only from the form or the Custom button', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: report(route.request().postDataJSON()) }),
  );
  await page.goto('/#/home');
  const home = page.getByRole('region', { name: 'Home' });
  const custom = home.getByRole('button', { name: 'Custom' });
  const from = home.getByLabel('From');
  await custom.click();
  for (const other of [
    home.getByRole('button', { name: /^Tokens/ }),
    home.getByRole('button', { name: '7 days' }),
    home.getByLabel('Search sessions'),
  ]) {
    await other.focus();
    await page.keyboard.press('Escape');
    await expect(other).toBeFocused();
    await expect(from).toBeVisible();
  }
  await custom.focus();
  await page.keyboard.press('Escape');
  await expect(from).toHaveCount(0);
  await expect(custom).toBeFocused();
  await custom.click();
  await home.getByRole('button', { name: 'Cancel' }).focus();
  await page.keyboard.press('Escape');
  await expect(from).toHaveCount(0);
  await expect(custom).toBeFocused();
});

test('figure cards keep their height while figures load at 390', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await mockApi(page);
  let gate: Promise<void> | undefined;
  let release = () => {};
  const hold = () => (gate = new Promise<void>((resolve) => (release = resolve)));
  await page.route('**/api/statistics', async (route) => {
    const body = route.request().postDataJSON();
    if (!body.statusOnly && !body.choices) await gate;
    await route.fulfill({ json: report(body) });
  });
  await stopClock(page);
  hold();
  await page.goto('/#/home');
  const home = page.getByRole('region', { name: 'Home' });
  const cards = home.getByRole('button', { name: /^(Cost|Tokens|Cache-read)/ });
  const loading = home.getByRole('button', { name: 'Tokens Loading' });
  const loaded = home.getByRole('button', { name: 'Tokens 305' });
  const heights = () =>
    cards.evaluateAll((elements) => elements.map((e) => e.getBoundingClientRect().height));
  await expect(loading).toBeVisible();
  await expect(cards).toHaveCount(4);
  const first = await heights();
  release();
  await expect(loaded).toBeVisible();
  expect(await heights()).toEqual(first);
  hold();
  const request = page.waitForRequest(
    (r) =>
      r.url().endsWith('/api/statistics') &&
      !r.postDataJSON().statusOnly &&
      !r.postDataJSON().choices,
  );
  await home.getByRole('button', { name: '30 days' }).click();
  await request;
  await page.clock.runFor(499);
  await expect(loaded).toBeVisible();
  await page.clock.runFor(1);
  await expect(loading).toBeVisible();
  expect(await heights()).toEqual(first);
  release();
  await expect(loaded).toBeVisible();
  expect(await heights()).toEqual(first);
});

for (const width of [1920, 390, 360, 320])
  test(`the custom date form is one group below the date buttons at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockApi(page);
    await page.route('**/api/statistics', (route) =>
      route.fulfill({ json: report(route.request().postDataJSON()) }),
    );
    await page.goto('/#/home');
    const home = page.getByRole('region', { name: 'Home' });
    await home.getByRole('button', { name: 'Custom' }).click();
    const box = async (target: Locator) => (await target.boundingBox())!;
    const button = (name: string) => box(home.getByRole('button', { name }));
    const group = home.getByRole('group', { name: 'Date range' });
    const ranges = await box(group);
    expect(ranges.x + ranges.width).toBeLessThanOrEqual(width);
    const segments = await group.getByRole('button').all();
    const first = await box(segments[0]);
    for (const segment of segments) {
      expect((await box(segment)).y).toBe(first.y);
      expect(await segment.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    const from = await box(home.getByLabel('From'));
    const to = await box(home.getByLabel('To', { exact: true }));
    const apply = await button('Apply dates');
    const cancel = await button('Cancel');
    const right = (b: { x: number; width: number }) => b.x + b.width;
    expect(right(cancel)).toBeCloseTo(right(ranges), 0);
    expect(from.y).toBeGreaterThanOrEqual(ranges.y + ranges.height);
    expect(cancel.y).toBe(apply.y);
    expect(cancel.x - right(apply)).toBeLessThanOrEqual(8);
    if (width > 390) {
      // All on one line.
      expect(to.y).toBe(from.y);
      expect(Math.abs(apply.y + apply.height / 2 - (from.y + from.height / 2))).toBeLessThan(3);
      expect(apply.x - right(to)).toBeLessThanOrEqual(8);
    } else {
      expect(apply.y).toBeGreaterThanOrEqual(to.y + to.height);
      if (width === 390) expect(to.y).toBe(from.y);
    }
    for (const b of [from, to, apply, cancel]) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(right(b)).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

test('custom dates take focus, apply with Enter and keep edits', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ json: report(route.request().postDataJSON()) }),
  );
  await page.goto('/#/home');
  const home = page.getByRole('region', { name: 'Home' });
  const custom = home.getByRole('button', { name: 'Custom' });
  const from = home.getByLabel('From');
  const to = home.getByLabel('To', { exact: true });
  await custom.press('Enter');
  await expect(from).toBeFocused();
  await from.fill('2026-06-03');
  await to.fill('2026-06-05');
  await custom.click();
  await expect(from).toHaveValue('2026-06-03');
  await expect(to).toHaveValue('2026-06-05');
  await to.press('Enter');
  await expect(page).toHaveURL(/from=2026-06-03&to=2026-06-05/);
  await expect(custom).toBeFocused();
});
