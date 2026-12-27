import { expect, test } from '@playwright/test';
import { toWireAnalysis } from '../../src/lib/testing/wire-analysis';
import { economicsScenario } from './economics-scenario';
import { catalogueHeaders, generation, mockApi } from './mock-api';

test.skip(process.env.HIGHWATER_BROWSER_INTEGRATED === '1', 'Uses mocked analysis responses.');

test('malformed initial and replacement analyses keep the standalone view recoverable', async ({
  page,
}) => {
  await mockApi(page);
  const good = toWireAnalysis(economicsScenario());
  good.session.id = 'browser-smoke';
  const bad = structuredClone(good);
  bad.modelCalls[0].tokenAnalysis.age = null!;
  let payload = bad;
  await page.route('**/api/sessions/**/analysis', (route) => route.fulfill({ json: payload }));
  await page.goto('/#/session/browser-smoke');
  const river = page.getByRole('application', { name: 'Context River' });
  await expect(page.getByText('Could not render this session')).toBeVisible();
  await expect(river).toHaveCount(0);
  payload = good;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(river).toBeVisible();
  payload = bad;
  await page.route('**/api/sessions', (route) =>
    route.fulfill({ status: 304, headers: catalogueHeaders('"catalog-v0"', 1) }),
  );
  await page.evaluate(
    (generation) =>
      window.dispatchEvent(
        new MessageEvent('mockSessionsChanged', {
          data: JSON.stringify({ generation, revision: '1' }),
        }),
      ),
    generation,
  );
  await expect(page.getByRole('status', { name: 'Refresh warnings' })).toContainText(
    'showing cached analysis',
  );
  await expect(river).toBeVisible();
});

for (const scope of ['At call', 'Cumulative'])
  test(`Composition List combines unfamiliar estimate notes: ${scope}`, async ({ page }) => {
    const analysis = economicsScenario();
    analysis.contextItems[0].tokenEstimates[0].noteCodes = ['newOne', 'newTwo'];
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await mockApi(page, analysis);
    await page.goto('/#session=browser-smoke&pin=2');
    await page.getByRole('tab', { name: 'Composition' }).click();
    await page.getByRole('button', { name: scope, exact: true }).click();
    await page.getByRole('button', { name: 'List', exact: true }).click();
    const row = page.locator('.composition-list [data-composition-item="a"]');
    await expect(row.getByText(/Additional estimate limitation/)).toHaveCount(1);
    expect(errors).toEqual([]);
  });

test('unfamiliar codes leave raw evidence available across the River, Composition and inspectors', async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on('pageerror', (e) => errors.push(e));
  const analysis = economicsScenario();
  const codes = ['__proto__', 'toString', 'constructor'];
  analysis.reconstruction = { status: 'partial', explanationCodes: codes };
  analysis.turns = [
    {
      firstCall: 1,
      lastCall: 4,
      prompt: 'A recorded turn',
      durationMs: null,
      status: 'constructor' as never,
      combinedCalls: false,
    },
  ];
  const call = analysis.modelCalls[1];
  call.tokenAnalysis.explanationCodes = codes;
  call.economics.policyId = 'constructor';
  analysis.economics.supportedPolicyIds.push('constructor');
  analysis.economics.costBasis = 'toString' as never;
  call.costAssessment.classificationRule = 'constructor' as never;
  const item = analysis.contextItems[0];
  item.preview = { kind: 'future' as never, text: 'Literal <script> preview', truncated: false };
  item.tokenEstimates[0].noteCodes = codes;
  item.tokenEstimates[0].method = 'constructor' as never;
  analysis.lineage.push({ kind: 'other' as never, from: item.id, to: item.id });
  await mockApi(page, analysis);
  await page.goto('/#session=browser-smoke&pin=2');
  await expect(page.getByRole('application', { name: 'Context River' })).toBeVisible();
  const turn = page.getByRole('region', { name: 'Turn', exact: true });
  await expect(turn).toContainText('A recorded turn');
  await expect(turn.locator('.status')).toHaveCount(0);
  const details = page.getByRole('region', { name: 'Pinned call 2' });
  await details.getByText('Usage, cache and cost', { exact: true }).click();
  await expect(details).toContainText('Cache read (raw field)');
  await expect(details).toContainText('Unsupported policy');
  await expect(details).not.toContainText('Cache-read share dropped');
  await expect(details).not.toContainText('Billed per token');
  await page.locator('.lifespan-disclosure > summary').click();
  await page.locator('[data-lifespan-item-id="a"] .segment').first().click();
  await expect(page.locator('.item-details')).toContainText('Literal <script> preview');
  await page.getByRole('tab', { name: 'Composition' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Composition' })).toBeVisible();
  expect(errors).toEqual([]);
});
