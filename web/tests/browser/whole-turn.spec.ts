import { test, expect } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import type {} from '../embed-harness';
import { mockApi } from './mock-api';

for (const fixture of ['system-context', 'failed-tool', 'missing-first', 'missing-last']) {
  for (const layout of ['standalone', 'compact'] as const) {
    test(`whole-turn ${fixture} in ${layout}`, async ({ page }) => {
      const source = fixture.startsWith('missing-') ? 'system-context' : fixture;
      const analysis = JSON.parse(await readFile(`../fixtures/analysis/${source}.json`, 'utf8'));
      if (fixture === 'missing-first') analysis.turns[0].summary.firstCallInputTokens = null;
      if (fixture === 'missing-last') analysis.turns[0].summary.lastCallInputTokens = null;
      await page.setViewportSize({ width: layout === 'compact' ? 420 : 1400, height: 1100 });
      if (layout === 'compact') {
        const bundle = await readFile('../integrations/bb/vendor/highwater-embed.js', 'utf8');
        await page.route('**/embed-module.js*', (route) =>
          route.fulfill({ contentType: 'text/javascript', body: bundle }),
        );
        await page.addInitScript((analysis) => {
          window.highwaterPayload = analysis;
          window.highwaterSections = ['call'];
          window.highwaterDensity = 'compact';
        }, analysis);
        await page.goto('/tests/embed.html');
      } else {
        await mockApi(page, analysis);
        await page.goto('/#/session/browser-smoke');
        await page
          .getByRole('button', {
            name: `Pin model call ${analysis.modelCalls.length}`,
            exact: true,
          })
          .click();
      }
      await page.getByText('Whole turn', { exact: true }).click();
      const disclosure = page.locator('.whole-turn');
      const input = disclosure.locator('dt').filter({ hasText: /^Input$/ });
      await expect(input).toBeVisible();
      const size = await input.evaluate((element) => ({
        height: element.getBoundingClientRect().height,
        line: parseFloat(getComputedStyle(element).lineHeight),
      }));
      expect(size.height).toBeLessThanOrEqual(size.line);
      const valueSize = await input
        .locator('..')
        .locator('dd')
        .evaluate((element) => ({
          height: element.getBoundingClientRect().height,
          line: parseFloat(getComputedStyle(element).lineHeight),
        }));
      expect(valueSize.height).toBeLessThanOrEqual(valueSize.line);
      if (fixture === 'system-context') {
        await expect(disclosure).toContainText('600 → 560');
        await expect(disclosure).not.toContainText('Tools run most');
      } else if (fixture === 'failed-tool') {
        await expect(disclosure).toContainText('Failed tool calls 1');
        await expect(disclosure).not.toContainText('Tools run most');
        await expect(disclosure).toContainText('No call in this turn has recorded usage.');
        await expect(disclosure).not.toContainText('Unknown → Unknown');
      } else {
        await expect(disclosure).toContainText(
          fixture === 'missing-first'
            ? 'Input shown for the last call; first call input was not recorded.'
            : 'Input shown for the first call; last call input was not recorded.',
        );
      }
      await mkdir('../target/screenshots', { recursive: true });
      await page.screenshot({
        path: `../target/screenshots/whole-turn-no-tool-summary-${fixture}-${layout}.png`,
        fullPage: true,
      });
    });
  }
}
