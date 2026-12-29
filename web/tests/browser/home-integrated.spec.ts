import { test, expect, type Page } from '@playwright/test';

// The sessions come from scripts/generate-home-fixtures.py. Every expected value here is worked
// out by hand from their calls and prompts. The server is in Sydney and the browser is not.
const server = process.env.HIGHWATER_HOME_URL;
test.use({ baseURL: server, timezoneId: 'America/Los_Angeles' });
test.skip(!server, 'run scripts/browser-smoke.py home');

const home = (page: Page) => page.getByRole('region', { name: 'Home' });
const card = (page: Page, name: string) =>
  home(page)
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .locator('strong');
const missing = (page: Page) => home(page).getByRole('img', { name: 'Missing measurements' });
const tooltip = (page: Page) => page.getByRole('tooltip');
const interval = (page: Page, date: string) => page.locator(`[data-interval="${date}"]`);
const rows = (page: Page) => page.getByRole('region', { name: 'Sessions' }).locator('tr.entry');
const groups = (page: Page) =>
  page.getByRole('region', { name: 'Breakdown' }).locator('button[data-ref]');

async function open(page: Page, query: string) {
  await page.goto(`/#/home?${query}`);
  await expect(home(page).locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(home(page)).toContainText('Australia/Sydney');
  await expect(home(page)).toContainText(/\d+ active sessions?/);
}

test('integrated Home without figures groups matching children and blocks saved filters', async ({
  page,
}) => {
  const disabled = process.env.HIGHWATER_HOME_DISABLED_URL!;
  await page.goto(`${disabled}/#/home?period=7d&model=saved&provider=saved`);
  await expect(home(page)).toContainText('Saved filters cannot be applied: model, provider');
  await expect(rows(page)).toHaveCount(0);
  await expect(page.getByRole('grid')).toHaveCount(0);
  const search = page.getByRole('searchbox', { name: 'Search sessions' });
  await search.fill('zebrafish');
  await page.getByRole('button', { name: 'Clear model and provider filters' }).click();
  await expect(page).toHaveURL(/period=7d/);
  await expect(page).not.toHaveURL(/model=|provider=/);
  await expect(search).toHaveValue('zebrafish');
  await expect(rows(page)).toHaveText([/Navigation only/]);
  await home(page)
    .getByRole('button', { name: /Show 1 child of/ })
    .click();
  await expect(rows(page)).toHaveText([/Navigation only/, /zebrafish/]);
  await expect(home(page)).toContainText('Prompt search is off');
  await expect(home(page)).not.toContainText(/Figures pending|Matching calls|Cost \(USD\)/);
  await home(page).getByLabel('Child sessions').selectOption('individual');
  await expect(rows(page)).toHaveText([/zebrafish/]);
});

test('integrated Home reapplies a saved model when statistics recover', async ({
  page,
  request,
}) => {
  const api = new URL('/api/statistics', server).href;
  let model = '';
  await expect
    .poll(async () => {
      const response = await request.post(api, { data: { period: 'all', choices: 'model' } });
      model =
        (await response.json()).options?.items.find((item: { name: string | null }) => item.name)
          ?.ref ?? '';
      return model;
    })
    .not.toBe('');
  const disabled = process.env.HIGHWATER_HOME_DISABLED_URL!;
  await page.goto(`${disabled}/#/home?period=all&model=${model}`);
  await expect(home(page)).toContainText('Saved filters cannot be applied: model');
  await expect(rows(page)).toHaveCount(0);
  // Send subsequent statistics requests to the enabled server with the same fixtures.
  await page.route('**/api/statistics', async (route) => {
    const data = route.request().postDataJSON();
    if (!data.statusOnly) expect(data.model).toBe(model);
    await route.fulfill({ response: await request.post(api, { data }) });
  });
  try {
    await page.getByRole('button', { name: 'Retry statistics' }).click();
    await expect(rows(page).first()).toBeVisible();
    await expect(home(page).getByRole('combobox', { name: 'Model' })).toHaveValue(model);
    await expect(page).toHaveURL(new RegExp(`model=${model}`));
  } finally {
    // Finish forwarding statistics requests before Playwright disposes the request fixture.
    await page.unrouteAll({ behavior: 'wait' });
  }
});

test('integrated Home figures match the design examples', async ({ page }) => {
  // The worked example, with five more models that week.
  const june = 'from=2026-06-01&to=2026-06-07&groupBy=model&granularity=weekly';
  await open(page, `${june}&metric=cacheReadShare`);
  await expect(card(page, 'Cost \\(USD\\)')).toHaveText('$5.60');
  // (80 + 20 + 5 × 90) / (100 + 300 + 5 × 100)
  await expect(card(page, 'Cache-read share')).toHaveText('61.1%');
  const note = (name: RegExp) => home(page).getByRole('button', { name }).locator('small');
  await expect(note(/^Cache-read share/)).toHaveText('550 cached tokens');
  await expect(note(/^Cost per prompt/)).toHaveText('1 prompt');
  await expect(note(/^Tokens/)).toBeEmpty();
  await expect(groups(page)).toHaveCount(5);
  await interval(page, '2026-06-01').hover();
  await expect(tooltip(page)).toContainText('Other25.0%');
  await home(page)
    .getByRole('button', { name: /^Cost per prompt/ })
    .click();
  await expect(tooltip(page)).toHaveCount(0);
  await interval(page, '2026-06-01').hover();
  await expect(tooltip(page)).toContainText('Overall$5.60');
  await expect(tooltip(page)).toContainText('Other$0.60');

  // Tuesday alone has calls but no prompt.
  await open(page, 'from=2026-06-01&to=2026-06-02');
  await interval(page, '2026-06-02').click();
  await expect(card(page, 'Cost \\(USD\\)')).toHaveText('$5.40');
  await expect(rows(page)).toContainText(['$5.40']);
  await home(page)
    .getByRole('button', { name: /^Cost per prompt/ })
    .click();
  await expect(card(page, 'Cost per prompt')).toHaveText('No prompts');
  await expect(interval(page, '2026-06-01')).toHaveAttribute('data-mark', 'value');
  await expect(interval(page, '2026-06-02')).toHaveAttribute('data-mark', 'none');

  // Other pools costs and prompts: (0.20 + 1.20) / (1 + 3).
  await open(page, 'from=2026-07-01&to=2026-07-31&metric=costPerPrompt');
  await expect(card(page, 'Cost per prompt')).toHaveText('$0.71');
  await interval(page, '2026-07-07').hover();
  await expect(tooltip(page)).toContainText('Other$0.35');

  // Two prompts, $0.20 of calls and one call without a price.
  await open(page, 'from=2026-09-01&to=2026-09-30&metric=costPerPrompt');
  await expect(card(page, 'Cost per prompt')).toHaveText('$0.10');
  await expect(home(page)).toContainText('1 unpriced call');
  await expect(missing(page)).toBeVisible();
});

test('integrated Home token coverage tells zero, unknown and no activity apart', async ({
  page,
}) => {
  await open(page, 'from=2026-08-03&to=2026-08-09&metric=tokens&groupBy=agent');
  await expect(card(page, 'Tokens')).toHaveText('1K');
  await home(page).getByRole('combobox', { name: 'Agent' }).selectOption({ label: 'Pi' });
  await expect(card(page, 'Tokens')).toHaveText('0');
  await expect(groups(page)).toHaveText([/Pi.*0/]);
  await expect(missing(page)).toHaveCount(1);
  await home(page).getByText('Coverage & dates').click();
  const coverage = home(page)
    .locator('dl:visible')
    .filter({ has: page.getByText('Tokens', { exact: true }) })
    .first();
  for (const line of [
    'Qualifying calls 1',
    'Missing input only 1',
    'Missing output only 1',
    'Missing both 1',
  ])
    await expect(coverage).toContainText(line);
  await expect(home(page).locator('dl:visible').first()).toContainText('Failed placeholders 1');

  const agent = new URL(page.url().replace('#/home', '')).searchParams.get('agent');
  await open(page, `from=2026-08-04&to=2026-08-09&agent=${agent}`);
  await expect(card(page, 'Tokens')).toHaveText('Unknown');
  await open(page, `from=2026-08-06&to=2026-08-09&agent=${agent}`);
  await expect(card(page, 'Tokens')).toHaveText('No activity');
  await open(page, 'from=2026-08-03&to=2026-08-09');
  await home(page).getByRole('combobox', { name: 'Agent' }).selectOption({ label: 'Claude Code' });
  await expect(card(page, 'Tokens')).toHaveText('1K');
  await expect(missing(page)).toHaveCount(0);

  // No working directory, model or provider, and a call and two prompts without times.
  await open(page, 'from=2026-05-01&to=2026-05-31');
  await expect(card(page, 'Cost \\(USD\\)')).toHaveText('Unknown');
  await expect(groups(page)).toContainText(['No project']);
  await expect(home(page)).toContainText('Unknown model');
  await expect(home(page)).toContainText('Unknown provider');
  await page.getByRole('button', { name: 'Show undated activity' }).click();
  await expect(home(page)).toContainText('1 active session · 2 prompts · 1 model call');
  // Pricing needs a time, even for the $0.25 the agent recorded for the undated call.
  await expect(card(page, 'Cost \\(USD\\)')).toHaveText('Unknown');
  await expect(card(page, 'Cost per prompt')).toHaveText('Unknown');
  await home(page).getByText('Coverage & dates').click();
  await expect(home(page)).toContainText('Missing time 1');
});

test('integrated Home combines a parent with its child', async ({ page }) => {
  await open(page, 'from=2026-11-01&to=2026-11-30&metric=costPerPrompt');
  // $0.20 and $0.40 over the parent's one prompt.
  await expect(card(page, 'Cost per prompt')).toHaveText('$0.60');
  await expect(home(page)).toContainText('2 active sessions · 1 prompt · 2 model calls');
  await expect(rows(page)).toHaveText([/Combined · 1 child.*\$0\.60/s]);
  // The first prompt comes from the session list, which has to match the statistics.
  await expect(rows(page).locator('button.title')).toHaveText('Plan the orchard');
  await expect(rows(page).locator('.first-prompt')).toHaveCount(0);
  await page.getByRole('button', { name: /^Show 1 child/ }).click();
  await expect(rows(page)).toHaveText([/Own figures.*\$0\.20/s, /zebrafish.*\$0\.40/s]);
  await expect(card(page, 'Cost per prompt')).toHaveText('$0.60');

  // The child is found by its description, and searching leaves the figures alone.
  const search = page.getByRole('searchbox', { name: 'Search sessions' });
  await search.fill('zebrafish');
  await expect(page.getByText('1 matching session')).toBeVisible();
  await expect(card(page, 'Cost per prompt')).toHaveText('$0.60');
  expect(page.url()).not.toMatch(/zebrafish|Orchard|Sydney/);

  // This word is only in a session's second prompt, which the session list does not hold.
  await open(page, 'from=2026-09-01&to=2026-09-30&metric=costPerPrompt');
  await search.fill('quokka');
  await expect(page.getByText('1 matching session')).toBeVisible();
  await expect(rows(page).locator('mark')).toHaveText('quokka');
  await expect(rows(page).locator('.prompt-snippet')).toContainText('Second, about the quokka');
  await search.fill('nonexistentquokka');
  await expect(page.getByText('No sessions match this search.')).toBeVisible();
  await search.clear();
  await expect(rows(page).first()).toBeVisible();
  await expect(rows(page).locator('.prompt-snippet')).toHaveCount(0);
  await expect(card(page, 'Cost per prompt')).toHaveText('$0.10');
});

test('integrated Home dates calls by the server zone across daylight saving', async ({ page }) => {
  // Calls of $1, $2, $4 and $8 half an hour either side of two midnights.
  for (const dates of [
    ['2026-04-04', '2026-04-05', '2026-04-06'],
    ['2026-10-03', '2026-10-04', '2026-10-05'],
  ]) {
    await open(page, `from=${dates[0]}&to=${dates[2]}`);
    await expect(page.locator('[data-interval]')).toHaveCount(3);
    for (const [index, cost] of [/\$1\.00$/, /\$6\.00$/, /\$8\.00$/].entries())
      await expect(interval(page, dates[index])).toHaveAttribute('aria-label', cost);
    await expect(card(page, 'Cost \\(USD\\)')).toHaveText('$15.00');
  }
});
