import { test, expect } from '@playwright/test';
import { chooseSession, showAgent, openCatalogueWithoutStatistics } from './home-catalogue';
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';

// Run serially because these tests change the fixture that the same server reads.
test.describe.configure({ mode: 'default' });

test.use({ baseURL: process.env.HIGHWATER_CLAUDE_CODE_URL });
const projects = process.env.HIGHWATER_CLAUDE_CODE_FIXTURE;

interface Listed {
  id: string;
  displayName: string;
  harness: string;
  parentReference?: string | null;
  subagentType?: string;
}

async function listed(page: import('@playwright/test').Page): Promise<Listed[]> {
  return (await (await page.request.get('/api/sessions')).json()).sessions;
}

test('integrated Claude Code catalogue, coverage, costs and subagents', async ({ page }) => {
  test.skip(
    !projects,
    'Run scripts/browser-smoke-claude-code-integrated.sh with synthetic fixtures.',
  );
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));
  await page.goto('/');
  const sessions = await listed(page);
  const claudeCode = sessions.filter((session) => session.harness === 'claude-code');
  expect(claudeCode).toHaveLength(17);
  expect(sessions.some((session) => session.harness === 'pi')).toBe(true);
  for (const session of claudeCode) expect(session.id).toMatch(/^claude-code-[0-9a-f]{12}$/);
  const compaction = claudeCode.find((session) => session.displayName === 'project · 00000006')!;
  const subagent = claudeCode.find((session) => session.subagentType === 'statusline-setup')!;
  expect(subagent.displayName).toBe('Configure the status line');
  expect(subagent.parentReference).toBe(
    claudeCode.find((session) => session.displayName === 'project · 00000016')!.id,
  );

  await showAgent(page, 'Claude Code');
  const subagentRow = page.locator(`tr[data-session="${subagent.id}"]`);
  const expand = page.locator(`[data-session-control="expand:${subagent.parentReference}"]`);
  await expect(expand).toBeVisible();
  await expect(subagentRow).not.toBeAttached();
  await expand.click();
  await expect(subagentRow).toBeAttached();
  const analysisResponse = page.waitForResponse(
    (response) => response.url().includes(compaction.id) && response.url().endsWith('/analysis'),
  );
  await chooseSession(page, compaction.id);
  const response = await analysisResponse;
  expect(response.status()).toBe(200);
  const analysis = await response.json();
  expect(analysis.schemaVersion).toBe(1);
  expect(analysis.session.source).toBe('claude-code');
  expect(analysis.modelCalls).toHaveLength(4);
  expect(analysis.compactions).toHaveLength(1);
  const coverage = page.locator('#estimate-quality-note');
  await expect(coverage).toContainText("The agent's own model calls");
  await expect(coverage).toContainText('Some compaction records have no request usage');
  await expect(page.locator('.cost-metric')).toContainText('Estimated cost (USD)');
  await expect(page.locator('.cost-metric .metric-note')).not.toContainText([
    'covered by a subscription',
  ]);
  await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
  await page.getByRole('button', { name: 'Items', exact: true }).click();
  const river = page.getByRole('application', { name: 'Context River' });
  await river.getByRole('button', { name: 'Compaction summary', exact: true }).click();
  await expect(page.locator('.item-details')).toContainText('Compaction summary');
  await page.getByRole('tab', { name: 'Composition' }).click();
  await expect(page.getByRole('heading', { name: /^Cumulative context usage ·/ })).toBeVisible();
  const unchanged = await page.request.get(`/api/sessions/${compaction.id}/analysis`, {
    headers: { 'If-None-Match': response.headers()['etag'], 'X-Highwater-Preview': 'compact' },
  });
  expect(unchanged.status()).toBe(304);

  const withCheckpoint = claudeCode.find(
    (session) => session.displayName === 'project · 00000014',
  )!;
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await chooseSession(page, withCheckpoint.id);
  await page.locator('#session-details-summary').click();
  await expect(page.locator('#session-details')).not.toContainText("Claude Code's own total");
  // Only the per-turn table labels a cost here, not a second session total.
  const details = page.locator('#session-details');
  await expect(details.getByRole('rowheader', { name: /^Cost \(USD\)/ })).toBeVisible();
  await expect(details).not.toContainText(/Cost \(USD\)[\s\S]*Cost \(USD\)/);
  const headerCost = page.locator('.cost-metric b');
  await expect(headerCost).toHaveText('<$0.01');
  const amount = await headerCost.innerText();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(
    page.locator(`tr[data-session="${withCheckpoint.id}"] td:last-child strong`),
  ).toContainText(amount);
  await page.goBack();
  await page.locator('#session-details-summary').click();
  await expect(page.locator('#session-details')).not.toContainText('Cost recorded by');
  await page.getByRole('button', { name: 'About session cost' }).click();
  await expect(page.locator('#session-cost-note')).toContainText(
    'Estimated at API prices. Your subscription may cover this usage.',
  );
  await page.keyboard.press('Escape');
  const catalogue = await openCatalogueWithoutStatistics(page);
  const costCell = page.locator(`tbody tr[data-session-id="${withCheckpoint.id}"] td:last-child`);
  await expect(costCell).toHaveText(amount);
  await expect(costCell).toHaveAttribute(
    'title',
    /Recorded charges where the agent logs them, otherwise API prices, including for calls covered by a subscription\./,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const harness = catalogue.getByRole('combobox', { name: 'Agent' });
  await expect(harness).toBeHidden();
  await page.getByRole('button', { name: /^Filters \(/ }).click();
  await expect(harness).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
    .toBe(true);
  expect(pageErrors).toEqual([]);
});

test('integrated Claude Code refreshes a transcript that is still being written', async ({
  page,
}) => {
  test.skip(!projects, 'Synthetic embedded-server fixture only.');
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const simple = (await listed(page)).find(
    (session) => session.displayName === 'Synthetic greeting',
  )!;
  await page.goto('/#session=' + simple.id);
  await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
  const refreshed = page.waitForResponse(
    async (response) =>
      response.url().includes(simple.id) &&
      response.url().endsWith('/analysis') &&
      response.status() === 200 &&
      (await response.json()).modelCalls.length === 2,
  );
  const session = '00000001-0000-4000-8000-000000000000';
  const common = `"cwd":"/synthetic/project","sessionId":"${session}","version":"2.1.287"`;
  appendFileSync(
    join(projects!, '-synthetic-project/simple.jsonl'),
    `{"type":"user","uuid":"s1-u2","parentUuid":"s1-a1",${common},"timestamp":"2026-10-01T00:01:00.000Z","message":{"role":"user","content":"And again."}}\n` +
      `{"type":"assistant","uuid":"s1-a2","parentUuid":"s1-u2",${common},"timestamp":"2026-10-01T00:01:01.000Z","message":{"id":"msg_s1_2","model":"claude-opus-5-5","role":"assistant","content":[{"type":"text","text":"Hello again."}],"stop_reason":"end_turn","usage":{"input_tokens":1,"cache_read_input_tokens":100,"cache_creation_input_tokens":10,"output_tokens":3}}}\n`,
  );
  await refreshed;
  await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
  expect(errors).toEqual([]);
});
