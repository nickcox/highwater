import { captureHeader, checkClearStyle } from './river-header';
import { checkTurnLayout } from './turn-layout';
import { readFile } from 'node:fs/promises';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { adjacentCompactionAnalysis, testAnalysis } from '../../src/lib/context-river/test-data';
import { toWireAnalysis } from '../../src/lib/testing/wire-analysis';
import { appendRepeatedCall, sessionScenario } from '../../src/lib/testing/session-scenarios';
import type {} from '../embed-harness';

const integrated = process.env.HIGHWATER_BROWSER_INTEGRATED === '1';
test.skip(integrated, 'The embed harness is a separate library consumer, served by Vite.');

async function mountPayload(
  page: Page,
  initial: ReturnType<typeof toWireAnalysis>,
  sections?: string[],
  density?: 'standard' | 'compact',
): Promise<void> {
  const bundle = await readFile(
    new URL('../../../integrations/bb/vendor/highwater-embed.js', import.meta.url),
    'utf8',
  );
  await page.route('**/embed-module.js*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: bundle }),
  );
  await page.addInitScript(
    ({ analysis, sections, density }) => {
      window.highwaterPayload = analysis;
      if (sections) window.highwaterSections = sections as typeof window.highwaterSections;
      if (density) window.highwaterDensity = density;
    },
    { analysis: initial, sections, density },
  );
  await page.setViewportSize({ width: 1400, height: 1100 });
  await page.goto('/tests/embed.html');
}

async function open(page: Page, sections?: string[], density?: 'standard' | 'compact') {
  await mountPayload(page, toWireAnalysis(testAnalysis()), sections, density);
  await expect(
    page.locator('#embed').getByRole('application', { name: 'Context River' }),
  ).toBeVisible();
  await expect(
    page
      .locator('#embed')
      .getByRole('button', { name: sections ? 'Previous call' : 'Next call', exact: true }),
  ).toBeEnabled();
}

for (const version of ['0.9.0', '1.2.0']) {
  test(`current embed renders a v${version} analysis without a matching binary`, async ({
    page,
  }) => {
    const data = JSON.parse(
      await readFile(new URL(`../compat/v${version}.json`, import.meta.url), 'utf8'),
    );
    await mountPayload(page, data);
    const app = page.locator('#embed');
    await expect(app.getByRole('application', { name: 'Context River' })).toBeVisible();
    const number = app.getByRole('spinbutton', { name: 'Call number' });
    await number.fill('2');
    await number.press('Enter');
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
    await expect(app.getByRole('alert')).toHaveCount(0);
  });
}

test('duplicate supported lineage cannot replace the mounted River', async ({ page }) => {
  const data = JSON.parse(
    await readFile(
      new URL('../../../fixtures/analysis/system-context.json', import.meta.url),
      'utf8',
    ),
  );
  await open(page);
  const app = page.locator('#embed');
  await app.getByRole('button', { name: 'Items', exact: true }).click();
  data.lineage.push({ ...data.lineage[0] });
  await page.evaluate((input) => window.highwaterHarness.replace(input), data);
  await expect(app.getByRole('alert')).toContainText('Duplicate lineage edge');
  await expect(app.getByRole('application', { name: 'Context River' })).toBeVisible();
});

test('malformed initial and replacement payloads do not publish a broken embed', async ({
  page,
}) => {
  const good = toWireAnalysis(testAnalysis());
  const bad = structuredClone(good);
  bad.contextItems[0] = null!;
  await mountPayload(page, bad);
  const app = page.locator('#embed');
  const river = app.getByRole('application', { name: 'Context River' });
  await expect(app.getByRole('alert')).toContainText('Analysis is inconsistent');
  await expect(river).toHaveCount(0);
  await page.evaluate((data) => window.highwaterHarness.replace(data), good);
  await expect(river).toBeVisible();
  await page.evaluate((data) => window.highwaterHarness.replace(data), bad);
  await expect(app.getByRole('alert')).toContainText('Analysis is inconsistent');
  await expect(river).toBeVisible();
});

test('adjacent compactions select their own summaries in separate and clustered markers', async ({
  page,
}) => {
  await open(page);
  const app = page.locator('#embed');
  const analysis = adjacentCompactionAnalysis();
  await app.evaluate((el) => (el.style.width = '960px'));
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  const toggle = app.getByRole('button', { name: 'Cache & cost', exact: true });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
  const markers = app.locator('.track-compaction-marker');
  const details = app.getByRole('button', { name: 'Compaction details', exact: true });
  const selected = app.locator('#selected-item-summary');
  await expect(markers).toHaveCount(2);
  for (const [index, label] of ['Other summary', 'Compaction summary'].entries()) {
    await markers.nth(index).locator('.event-hit').click();
    await details.click();
    await expect(selected).toContainText(label);
  }
  await app.evaluate((el) => (el.style.width = '240px'));
  const cluster = app.locator('.track-event-cluster');
  await expect(cluster).toHaveCount(1);
  for (const [index, label] of ['Other summary', 'Compaction summary'].entries()) {
    await cluster.press('Enter');
    await expect(details).toHaveCount(2);
    await details.nth(index).press('Enter');
    await expect(selected).toContainText(label);
  }
  await app.locator('summary', { hasText: 'Zoom' }).click();
  const zoomIn = app.getByRole('button', { name: 'Zoom in', exact: true });
  for (let step = 0; step < 3; step++) await zoomIn.click();
  await expect(markers).toHaveCount(2);
  await markers.first().press('Enter');
  await details.press('Enter');
  await expect(selected).toContainText('Other summary');
});

test('compaction IDs a and a-close keep keyboard focus in the active embed', async ({ page }) => {
  await open(page);
  await page.evaluate((data) => {
    window.highwaterHarness.replace(data);
    window.highwaterHarness.mountSecond();
  }, toWireAnalysis(adjacentCompactionAnalysis()));
  for (const app of [page.locator('#embed'), page.locator('#second-embed')]) {
    await app.evaluate((el) => (el.style.width = '960px'));
    const toggle = app.getByRole('button', { name: 'Cache & cost', exact: true });
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
    const markers = app.locator('.track-compaction-marker');
    await expect(markers).toHaveCount(2);
    const close = app.getByRole('button', { name: 'Close event breakdown' });
    await expect(markers.first()).toHaveAccessibleName(/\(ID a\)/);
    await expect(markers.last()).toHaveAccessibleName(/\(ID a-close\)/);
    async function checkFocus(trigger: Locator) {
      await trigger.press('Enter');
      await expect(close).toBeFocused();
      await close.press('Escape');
      await expect(trigger).toBeFocused();
    }
    await checkFocus(markers.first());
    await checkFocus(markers.last());
    await app.evaluate((el) => (el.style.width = '240px'));
    await checkFocus(app.locator('.track-event-cluster'));
  }
});

for (const width of [960, 240]) {
  test(`terminal compaction zoom uses only real calls at ${width}px`, async ({ page }) => {
    const analysis = sessionScenario('terminalCompaction');
    // At 240px this target change clusters with the boundaries before calls 3 and 5.
    if (width === 240) analysis.modelCalls[3].model = 'other';
    await mountPayload(page, toWireAnalysis(analysis));
    const app = page.locator('#embed');
    await app.evaluate((el, w) => (el.style.width = `${w}px`), width);
    const toggle = app.getByRole('button', { name: 'Cache & cost', exact: true });
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
    const zoom = app.getByRole('button', { name: 'Zoom to these calls' });
    if (width === 960) {
      await app.getByRole('button', { name: /Compaction before call 5/ }).press('Enter');
      await expect(zoom).toBeDisabled();
    } else {
      await app.locator('.track-event-cluster').press('Enter');
      await expect(app.getByText('3 events · calls 3, 4, 5')).toBeVisible();
      await zoom.click();
      await expect(app.getByTestId('visible-call-range')).toHaveText('Showing 3–4');
    }
  });
}

const contractDir = process.env.HIGHWATER_CONTRACT_DIR;
if (contractDir) {
  for (const input of ['pointer', 'keyboard']) {
    test(`OpenCode adjacent cluster zooms to calls 3–4 by ${input}`, async ({ page }) => {
      const data = JSON.parse(
        await readFile(`${contractDir}/opencode-modern-adjacent-auto.json`, 'utf8'),
      );
      await mountPayload(page, data);
      const app = page.locator('#embed');
      await app.evaluate((el) => (el.style.width = '240px'));
      const toggle = app.getByRole('button', { name: 'Cache & cost', exact: true });
      if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
      const cluster = app.locator('.track-event-cluster');
      if (input === 'keyboard') await cluster.press('Enter');
      else await cluster.locator('.event-hit').click();
      const dialog = app.getByRole('dialog', { name: 'Cache & cost event breakdown' });
      await expect(dialog).toContainText('5 events · calls 3, 4, 5');
      await expect(dialog).toContainText('Compaction before call 5');
      await expect(dialog.getByRole('button', { name: 'Compaction details' })).toHaveCount(3);
      const zoom = dialog.getByRole('button', { name: 'Zoom to these calls' });
      if (input === 'keyboard') await zoom.press('Enter');
      else await zoom.click();
      await expect(app.locator('.zoom-level')).toHaveText('3.0×');
      await expect(app.getByTestId('visible-call-range')).toHaveText('Showing 3–4');
    });
  }

  test('OpenCode terminal compaction keeps details but cannot zoom', async ({ page }) => {
    const data = JSON.parse(
      await readFile(`${contractDir}/opencode-modern-terminal-auto.json`, 'utf8'),
    );
    await mountPayload(page, data);
    const app = page.locator('#embed');
    const toggle = app.getByRole('button', { name: 'Cache & cost', exact: true });
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
    await app.getByRole('button', { name: /Compaction before call 4/ }).press('Enter');
    const dialog = app.getByRole('dialog', { name: 'Cache & cost event breakdown' });
    await expect(dialog).toContainText('Compaction before call 4');
    await expect(dialog.getByRole('button', { name: 'Zoom to these calls' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Compaction details' }).click();
    await expect(app.getByText('1 removed · 0 kept', { exact: true })).toBeVisible();
  });

  test('OpenCode adjacent checkpoints retain source sequences at both widths', async ({ page }) => {
    const data = JSON.parse(
      await readFile(`${contractDir}/opencode-modern-adjacent-auto.json`, 'utf8'),
    );
    await open(page);
    const app = page.locator('#embed');
    await app.evaluate((el) => (el.style.width = '960px'));
    await page.evaluate((analysis) => window.highwaterHarness.replace(analysis), data);
    const toggle = app.getByRole('button', { name: 'Cache & cost', exact: true });
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
    const triggers = app.locator('.track-event-trigger');
    const dialog = app.getByRole('dialog', { name: 'Cache & cost event breakdown' });
    for (const width of [960, 240]) {
      await app.evaluate((el, w) => (el.style.width = `${w}px`), width);
      await expect(triggers).toHaveCount(width === 960 ? 3 : 1);
      for (const [index, removed] of [4, 1].entries()) {
        await triggers.nth(width === 960 ? index : 0).press('Enter');
        await expect(dialog.getByRole('button', { name: 'Close event breakdown' })).toBeFocused();
        const row = dialog.getByRole('listitem').filter({
          hasText: `Compaction before call 4 (source sequence ${5 + index})`,
        });
        await row.getByRole('button', { name: 'Compaction details' }).click();
        await expect(app.getByText(`${removed} removed · 0 kept`, { exact: true })).toBeVisible();
        await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 4');
      }
    }
  });
}

test('a large compaction exposes every replaced item by keyboard at both widths', async ({
  page,
}, testInfo) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const analysis = testAnalysis();
  const source = analysis.contextItems[0];
  for (let i = 1; i < 147; i++) {
    const id = `result-${i}`;
    analysis.contextItems.push({
      ...source,
      id,
      sourceRecordId: id,
      label: i === 1 ? 'read: ' + 'long-path/'.repeat(12) : `Tool result ${i}`,
    });
    for (const call of analysis.modelCalls) {
      if (call.contextItemIds.includes(source.id)) call.contextItemIds.push(id);
      if (call.addedItemIds.includes(source.id)) call.addedItemIds.push(id);
      if (call.droppedItemIds.includes(source.id)) call.droppedItemIds.push(id);
      call.transitionItemCounts = {
        added: call.addedItemIds.length,
        retained: call.contextItemIds.length - call.addedItemIds.length,
        dropped: call.droppedItemIds.length,
      };
    }
    analysis.compactions[0].sourceItemIds.push(id);
    analysis.lineage.push({ from: id, to: 'summary', kind: 'frameworkCompaction' });
  }
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  const app = page.locator('#embed');
  const lineage = app.locator('.lineage-actions');
  const summary = lineage.getByText('Replaced items (147)');
  const links = lineage.getByRole('button', { name: /^Select predecessor / });
  for (const width of [320, 1300]) {
    await app.evaluate((el, w) => (el.style.width = `${w}px`), width);
    await app.getByRole('button', { name: 'Compaction summary', exact: true }).first().click();
    await expect(summary).toBeVisible();
    await expect(links).toHaveCount(0);
    await lineage.screenshot({ path: testInfo.outputPath(`lineage-${width}.png`) });
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(links).toHaveCount(147);
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
    await expect(links.first()).toHaveAccessibleName('Select predecessor bash: npm test');
    await lineage.screenshot({ path: testInfo.outputPath(`expanded-${width}.png`) });
    expect(await lineage.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await lineage
      .getByRole('button', { name: 'Select predecessor Tool result 146' })
      .press('Enter');
    await expect(app.locator('#selected-item-summary')).toContainText('Tool result 146');
    await lineage.getByRole('button', { name: 'Select successor Compaction summary' }).click();
    await expect(links).toHaveCount(0);
  }
});

test('built module uses its container and theme without changing the host page or shortcuts', async ({
  page,
}, testInfo) => {
  await open(page);
  const app = page.locator('#embed');
  const outside = page.getByRole('button', { name: 'Outside button' });
  await expect(outside).toHaveCSS('background-color', 'rgb(200, 20, 40)');
  await expect(page.getByRole('heading', { name: 'Unrelated host page' })).toHaveCSS(
    'font-family',
    /serif/,
  );
  await outside.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('l');
  await expect(app.locator('#pinned-call-summary')).toHaveCount(0);
  await app.getByRole('button', { name: 'Pin model call 1', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
  await expect(app.getByRole('button', { name: 'Pin model call 2', exact: true })).toBeFocused();
  const columns = await app
    .locator('.exploration-grid')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(columns.split(' ')).toHaveLength(1);
  const geometry = await app
    .locator('.river-ribbon-geometry path')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d')));
  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((theme) => window.highwaterHarness.setTheme(theme), theme);
    await expect(app).toHaveAttribute('data-theme', theme);
    expect(
      await app
        .locator('.river-ribbon-geometry path')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d'))),
    ).toEqual(geometry);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-theme'))).toBe(
      false,
    );
    expect(await page.evaluate(() => localStorage.getItem('highwater.theme.v1'))).toBeNull();
    await expect(outside).toHaveCSS('background-color', 'rgb(200, 20, 40)');
    await page.screenshot({ path: testInfo.outputPath(`embed-${theme}.png`), fullPage: true });
  }
  await app.getByRole('button', { name: 'Item types', exact: true }).click();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('test.highwater.presentation')!).river.display,
    ),
  ).toBe('itemTypes');
  expect(await page.evaluate(() => localStorage.getItem('highwater.presentation.v1'))).toBeNull();
  const group = app.getByRole('button', { name: /^Item type / }).first();
  await group.focus();
  await page.keyboard.press('Enter');
  const dialog = app.getByRole('dialog', { name: /^Item type .* breakdown$/ });
  await expect(dialog).toBeVisible();
  await expect(app.getByRole('button', { name: 'Close item type breakdown' })).toBeFocused();
  const bounds = await dialog.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1400);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(group).toBeFocused();
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
  await app.evaluate((el) => (el.style.width = '1100px'));
  await app.getByRole('button', { name: 'Clear selected item and pinned call' }).click();
  await expect(app.locator('button[aria-label="Fit all calls"]')).toBeDisabled();
  await app.getByRole('application', { name: 'Context River' }).focus();
  await page.evaluate(() =>
    window.addEventListener(
      'keydown',
      (event) => {
        document.documentElement.setAttribute(
          'data-escape-unhandled',
          String(!event.defaultPrevented),
        );
      },
      { once: true },
    ),
  );
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-escape-unhandled', 'true');
  await app.getByRole('button', { name: 'Items', exact: true }).click();
  await app.getByRole('button', { name: 'bash: npm test', exact: true }).first().hover();
  const hover = app.locator('.item-hover-position');
  await expect(hover).toBeVisible();
  const hoverBounds = await hover.boundingBox();
  expect(hoverBounds!.x).toBeGreaterThanOrEqual(0);
  expect(hoverBounds!.x + hoverBounds!.width).toBeLessThanOrEqual(1400);
});

test('turn statistics align with the fields above and scroll inside a narrow summary', async ({
  page,
}, testInfo) => {
  await open(page);
  await page.evaluate(() => window.highwaterHarness.setTheme('dark'));
  const analysis = testAnalysis();
  Object.assign(analysis.session, {
    source: 'opencode',
    workingDirectory: '/Users/demo/code/example/app',
    reportedUsageCoverage: { recordedCalls: 4, failedAttemptCalls: 0, missingCalls: 0 },
    reportedPromptTokens: 141700000,
    reportedCompletionTokens: 1800000,
    reportedReasoningTokens: 1400000,
  });
  for (const call of analysis.modelCalls) {
    call.reportedPromptTokens = 35425000;
    call.reportedCompletionTokens = 450000;
    call.provider = 'github-copilot';
    call.model = 'gpt-5.4';
  }
  const empty = { count: 0, average: null, median: null, p90: null };
  analysis.userTurnStats = {
    calls: { count: 1, average: 3, median: 3, p90: 3, max: 3, maxFirstCall: 1 },
    costUsd: empty,
    elapsedMs: empty,
    estimatedTimes: 0,
  };
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  const app = page.locator('#embed');
  await app.evaluate((el) => (el.style.width = '1200px'));
  await app.locator('#session-details-summary').click();
  const region = app.getByRole('region', { name: 'User turn statistics' });
  await expect(region.getByRole('table', { name: 'Per user turn · 1 turn' })).toBeVisible();
  const sections = app.locator('.detail-columns > section');
  await expect(sections.locator('h3')).toHaveText([
    'Usage breakdown',
    'Session metadata',
    /Per user turn/,
  ]);
  const checkCoverage = async (metric: string, text: string) => {
    const button = region.getByRole('button', { name: `About ${metric} per user turn` });
    await expect(app.getByText(text)).toBeHidden();
    await button.press('Enter');
    await expect(region.getByRole('note')).toContainText(text);
    await expect(region.getByRole('note')).toBeInViewport({ ratio: 1 });
    await button.press('Escape');
  };
  await checkCoverage('cost', 'Cost available for 0 of 1 turn');
  await checkCoverage('elapsed time', 'Elapsed time available for 0 of 1 turn');
  await expect(region.getByText('Unavailable')).toHaveCount(2);
  await expect(region.getByText('Unavailable').first()).toHaveAttribute('colspan', '4');
  await expect(region.getByRole('columnheader')).toHaveText(['Average', 'Median', 'P90', 'Max'], {
    useInnerText: true,
  });
  await expect(region.getByRole('button', { name: 'About P90' })).toHaveCount(0);
  analysis.userTurnStats = {
    calls: { count: 118, average: 14.64, median: 8, p90: 18, max: 29, maxFirstCall: 3 },
    costUsd: { count: 118, average: 1.52, median: 0.84, p90: 2.58, max: 3.15, maxFirstCall: 1 },
    elapsedMs: {
      count: 111,
      average: 1295000,
      median: 283000,
      p90: 1666000,
      max: 1800000,
      maxFirstCall: 2,
    },
    estimatedTimes: 5,
  };
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await checkCoverage('cost', 'Cost available for 118 of 118 turns');
  await checkCoverage('elapsed time', 'Elapsed time available for 111 of 118 turns (5 estimated)');
  await app.locator('#session-details-summary').focus();
  const panel = app.locator('.detail-columns');
  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 1100 });
    await app.evaluate((el, width) => (el.style.width = `${width - 48}px`), width);
    const [usage, metadata, turns] = await sections.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect()),
    );
    expect(usage.top).toBe(metadata.top);
    expect(turns.top).toBeGreaterThan(Math.max(usage.bottom, metadata.bottom));
    expect(turns.width).toBeCloseTo(usage.width + metadata.width, 0);
    const fields = await panel
      .locator('dl > div:nth-child(-n+2) dt')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().left));
    expect(fields).toHaveLength(4);
    for (const row of await region.locator('tr').all()) {
      const cells = await row.evaluate((el) =>
        Array.from(el.children, (cell) => ({
          left: cell.getBoundingClientRect().left,
          align: getComputedStyle(cell).textAlign,
        })),
      );
      expect(cells).toHaveLength(5);
      fields[4] = (fields[3] + turns.right) / 2;
      cells.forEach(({ left, align }, i) => {
        expect(Math.abs(left - fields[i])).toBeLessThan(1);
        expect(align).toBe('left');
      });
    }
    await panel.screenshot({ path: testInfo.outputPath(`details-${width}.png`) });
  }
  await app.evaluate((el) => (el.style.width = '320px'));
  await expect
    .poll(() =>
      sections.evaluateAll(([usage, metadata, table]) =>
        Math.min(
          metadata.getBoundingClientRect().top - usage.getBoundingClientRect().bottom,
          table.getBoundingClientRect().top - metadata.getBoundingClientRect().bottom,
        ),
      ),
    )
    .toBeGreaterThan(0);
  await expect(region.getByRole('columnheader', { name: 'Average' })).toHaveText('Avg', {
    useInnerText: true,
  });
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await region.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await panel.screenshot({ path: testInfo.outputPath('details-320.png') });
  await app.evaluate((el) => (el.style.width = '260px'));
  expect(await region.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await region.press('ArrowRight');
  await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  for (const name of ['About cost per user turn', 'About elapsed time per user turn']) {
    const button = region.getByRole('button', { name });
    await button.press('Enter');
    await expect(region.getByRole('note')).toBeInViewport({ ratio: 1 });
    await button.press('Escape');
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  }
  const pinned = app.locator('#pinned-call-summary');
  for (const [metric, call] of [
    ['model calls', 3],
    ['cost', 1],
    ['elapsed time', 2],
  ] as const) {
    const button = region.getByRole('button', {
      name: new RegExp(`Show turn with maximum ${metric}`),
    });
    if (call === 3) await button.click();
    else await button.press('Enter');
    await expect(pinned).toHaveText(`Pinned call ${call}`);
    await expect(pinned).toBeFocused();
    await expect(pinned).toBeInViewport();
  }
  expect(await app.locator('.summary').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );

  await app.evaluate((el) => (el.style.width = '320px'));
  analysis.userTurnStats.costUsd.max = 123456789.12;
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await expect(region.getByText('$123,456,789.12')).toBeVisible();
  expect(await region.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('updates reconcile selections, reset new sessions, and retain cached data on errors', async ({
  page,
}) => {
  await open(page);
  const app = page.locator('#embed');
  await app.getByRole('button', { name: 'Items', exact: true }).click();
  await app.getByRole('button', { name: 'bash: npm test', exact: true }).first().click();
  await app.getByRole('button', { name: 'Pin model call 2', exact: true }).click();
  await expect(app.getByRole('button', { name: 'Follow latest' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(testAnalysis()),
  );
  await expect(app.locator('#selected-item-summary')).toBeVisible();
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
  await page.evaluate(() => window.highwaterHarness.fail());
  await expect(app.getByRole('alert')).toContainText('Test analysis is unavailable');
  await expect(app.getByRole('application', { name: 'Context River' })).toBeVisible();
  await page.evaluate(() => window.highwaterHarness.recover());
  await expect(app.getByRole('alert')).toHaveCount(0);
  const other = testAnalysis();
  other.session.id = 'different-session';
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(other),
  );
  await expect(app.locator('#selected-item-summary')).toHaveCount(0);
  await expect(app.locator('#pinned-call-summary')).toHaveCount(0);
  await expect(app.getByRole('button', { name: 'Follow latest' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(app.getByRole('button', { name: 'Copy view link' })).toHaveCount(0);
});

test('Follow latest moves to the newest calls after a replacement and can be resumed after pinning', async ({
  page,
}) => {
  await open(page);
  const app = page.locator('#embed');
  const long = sessionScenario('longSession');
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  const last = long.modelCalls[long.modelCalls.length - 1].index;
  const live = app.getByTitle('Live', { exact: true });
  await expect(live).toBeVisible();
  await expect(app.getByRole('status').filter({ hasText: 'Live' })).toHaveCount(1);
  await expect(app.getByTestId('visible-call-range')).toHaveText(
    new RegExp(`^Showing (all|.*–${last})$`),
  );
  await app.getByRole('button', { name: 'Pin model call ' + last, exact: true }).focus();
  await page.keyboard.press('Enter');
  const follow = app.getByRole('button', { name: 'Follow latest' });
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await expect(live).toHaveCount(0);
  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await expect(live).toBeVisible();
  await expect(app.getByTestId('visible-call-range')).toHaveText(
    new RegExp(`^Showing (all|.*–${last})$`),
  );
});

test('zooming inside the latest turn stops following without changing the inspection', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const app = page.locator('#embed');
  const follow = app.getByRole('button', { name: 'Follow latest' });
  const range = app.getByTestId('visible-call-range');
  await app.evaluate((el) => {
    el.style.width = '900px';
  });
  const pin = app.locator('#pinned-call-summary');
  const analysis = sessionScenario('longSession');
  analysis.turns = [
    {
      firstCall: 1,
      lastCall: 160,
      prompt: 'Run the tests',
      durationMs: 2000,
      status: 'unfinished',
      combinedCalls: false,
    },
  ];
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await expect(pin).toHaveText('Pinned call 160');
  await app.locator('.call-overview ol').getByRole('button', { name: 'retained tail' }).click();
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await app.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(range).toHaveText(/Showing \d+–\d+$/);
  await expect(range).not.toContainText('–160');
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  const inspected = await range.innerText();
  async function append(index: number) {
    appendRepeatedCall(analysis, index);
    analysis.turns![0].lastCall = index;
    await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
    await expect(app.getByRole('group', { name: 'Context River navigation' })).toContainText(
      `/ ${index}`,
    );
  }
  await append(161);
  await expect(range).toHaveText(inspected);
  await expect(pin).toHaveText('Pinned call 160');
  await expect(app.locator('#selected-item-summary')).toContainText('retained tail');
  await follow.click();
  await expect(pin).toHaveText('Pinned call 161');
  await append(162);
  await expect(pin).toHaveText('Pinned call 162');
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
});

test('range zoom and drag pan stop only when the latest marker leaves the River', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const app = page.locator('#embed');
  const follow = app.getByRole('button', { name: 'Follow latest' });
  const range = app.getByTestId('visible-call-range');
  const scroll = app.locator('.river-scroll');
  const fit = app.getByRole('button', { name: 'Fit all calls' });
  await app.evaluate((el) => {
    el.style.width = '900px';
  });
  await page.evaluate(
    (data) => window.highwaterHarness.replace(data),
    toWireAnalysis(sessionScenario('longSession')),
  );
  await expect(range).toHaveText('Showing all');
  async function drag(from: number, to: number, pan = false) {
    await scroll.scrollIntoViewIfNeeded();
    const box = (await scroll.boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + from * box.width, y);
    if (pan) await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(box.x + to * box.width, y, { steps: 5 });
    await page.mouse.up();
    if (pan) await page.keyboard.up('Shift');
  }
  await drag(0.55, 0.99);
  await expect(range).toContainText('–160');
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await drag(0.3, 0.6, true);
  await expect(range).not.toContainText('–160');
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await drag(0.8, 0.2, true);
  await expect(range).toContainText('–160');
  await fit.click();
  await expect(range).toHaveText('Showing all');
  await app.evaluate((el) => {
    el.style.width = '800px';
  });
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await follow.click();
  await drag(0.15, 0.5);
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 160');
});

test('native sideways scrolling stops following, but replacement, resize and Fit all do not', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const app = page.locator('#embed');
  const follow = app.getByRole('button', { name: 'Follow latest' });
  const range = app.getByTestId('visible-call-range');
  const scroll = app.locator('.river-scroll');
  const analysis = sessionScenario('longSession');
  for (let i = 161; i <= 300; i++) appendRepeatedCall(analysis, i);
  await app.evaluate((el) => {
    el.style.width = '900px';
  });
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await expect(range).toContainText('–300');
  await app.evaluate((el) => {
    el.style.width = '800px';
  });
  await expect.poll(() => scroll.evaluate((el) => el.clientWidth)).toBeLessThan(800);
  await app.getByRole('button', { name: 'Fit all calls' }).click();
  await expect(range).toHaveText('Showing all');
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await app.getByRole('tab', { name: 'Composition' }).click();
  appendRepeatedCall(analysis, 301);
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await app.getByRole('tab', { name: 'River', exact: true }).click();
  await expect(range).toContainText('–301');
  await scroll.hover();
  const beforePan = await range.innerText();
  await page.mouse.wheel(-10, 0);
  await expect
    .poll(() => scroll.evaluate((el) => el.scrollWidth - el.clientWidth - el.scrollLeft))
    .toBeGreaterThan(5);
  await expect(range).not.toHaveText(beforePan);
  await expect(range).toHaveText(/–301$/);
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.wheel(-150, 0);
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await expect(range).not.toContainText('–301');
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 301');
  const inspected = await range.innerText();
  appendRepeatedCall(analysis, 302);
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await expect(app.getByRole('group', { name: 'Context River navigation' })).toContainText('/ 302');
  await expect(range).toHaveText(inspected);
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 301');
  await follow.click();
  await expect(range).toContainText('–302');
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 302');
  // The old viewport excludes the new end until the recent-calls command settles.
  for (let i = 303; i <= 350; i++) appendRepeatedCall(analysis, i);
  await page.evaluate((data) => window.highwaterHarness.replace(data), toWireAnalysis(analysis));
  await expect(range).toContainText('–350');
  await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 350');
  await scroll.hover();
  await page.mouse.wheel(100, 0);
  await page.mouse.wheel(0, 40);
  // Neither input changes the range, so wait for the River's scheduled scroll work.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -200);
  await page.keyboard.up('Control');
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
});

test('two views keep their DOM lookups and focus independent', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.highwaterHarness.mountSecond());
  const first = page.locator('#embed');
  const second = page.locator('#second-embed');
  await expect(second.getByRole('application', { name: 'Context River' })).toBeVisible();
  await first.getByRole('tab', { name: 'Composition' }).click();
  await page.keyboard.press('ArrowLeft');
  await expect(first.getByRole('tab', { name: 'River', exact: true })).toBeFocused();
  await second.getByRole('button', { name: 'Pin model call 1', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(second.getByRole('button', { name: 'Pin model call 2', exact: true })).toBeFocused();
  await expect(second.locator('#pinned-call-summary')).toHaveText('Pinned call 2');
  await expect(first.locator('#pinned-call-summary')).toHaveCount(0);
  await page.evaluate(() => window.highwaterHarness.destroy());
  await expect(first.getByRole('application', { name: 'Context River' })).toHaveCount(0);
  await expect(second.getByRole('application', { name: 'Context River' })).toHaveCount(0);
});

test('the panel order shows the latest call first and follows new calls until another is pinned', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans']);
  const app = page.locator('#embed');
  const order = await app
    .locator('.exploration-grid > *')
    .evaluateAll((nodes) => nodes.map((node) => node.className.split(' ')[0]));
  expect(order).toEqual(['summary-section', 'call-section', 'panel', 'inspector-column', 'panel']);
  const heading = app.locator('#call-overview-heading');
  const follow = app.getByRole('button', { name: 'Follow latest' });
  const initialCalls = testAnalysis().modelCalls;
  const first = initialCalls[initialCalls.length - 1].index;
  await expect(heading).toHaveText('Latest call');
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${first}`);
  await expect(follow).toHaveAttribute('aria-pressed', 'true');

  const long = sessionScenario('longSession');
  const last = long.modelCalls[long.modelCalls.length - 1].index;
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last}`);

  await app.getByRole('button', { name: 'Pin model call ' + last, exact: true }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last - 1}`);
  await expect(heading).toHaveText(`Call ${last - 1}`);
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last - 1}`);

  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last}`);
  await expect(heading).toHaveText('Latest call');
  const pressed = await follow.evaluate((el) => getComputedStyle(el).backgroundColor);

  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  expect(await follow.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(pressed);
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last}`);
  await expect(heading).toHaveText(`Call ${last}`);
  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'true');

  const largest = app.locator('.call-overview ol button').first();
  const label = await largest.textContent();
  await largest.click();
  const summary = app.locator('#selected-item-summary');
  await expect(summary).toBeFocused();
  await expect(summary).toBeInViewport();
  await expect(summary).toContainText(label!.trim());
  await app.evaluate((el) => (el.style.width = '1200px'));
  const clearItem = app.getByRole('button', { name: 'Clear selected item', exact: true });
  await clearItem.click();
  await expect(clearItem).toBeDisabled();
  await expect(summary).toHaveCount(0);
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last}`);
  await app.getByRole('application', { name: 'Context River' }).focus();
  await page.keyboard.press('Escape');
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last}`);

  await follow.click();
  await app.getByRole('button', { name: 'Clear selected item and pinned call' }).click();
  await expect(app.locator('#pinned-call-summary')).toHaveCount(0);
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  await expect(app.locator('#pinned-call-summary')).toHaveCount(0);

  await follow.click();
  await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${last}`);
  await app.getByRole('button', { name: 'Show all in Composition' }).click();
  await expect(app.getByRole('tab', { name: 'Composition' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(app.getByRole('button', { name: 'At call', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('Latest call Details and its return keep the pin and the selected item', async ({ page }) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const app = page.locator('#embed');
  await app.evaluate((el) => {
    el.style.width = '400px';
  });
  await app.locator('.call-overview ol').getByRole('button', { name: 'retained tail' }).click();
  await expect(app.getByRole('button', { name: 'Follow latest' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(app.locator('#selected-item-summary')).toContainText('retained tail');
  const details = app.getByRole('button', { name: 'Details', exact: true });
  await details.click();
  const call = app.locator('#pinned-call-summary');
  await expect(call).toBeFocused();
  await expect(call).toHaveText('Pinned call 4');
  await app.getByRole('button', { name: 'Back to latest call' }).click();
  await expect(details).toBeFocused();
  await expect(details).toBeInViewport();
  await expect(call).toHaveText('Pinned call 4');
  await expect(app.locator('#selected-item-summary')).toContainText('retained tail');
  await app.getByRole('button', { name: 'View item', exact: true }).click();
  await expect(app.locator('#selected-item-summary')).toBeFocused();
  await app.getByRole('button', { name: 'Close pinned call' }).click();
  await expect(app.getByRole('button', { name: 'Follow latest' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(app.getByRole('button', { name: 'View call', exact: true })).toHaveCount(0);
  await app.getByRole('button', { name: 'View item', exact: true }).click();
  await expect(app.locator('#selected-item-summary')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(app.locator('.river-panel .panel-actions')).toBeHidden();
});

test('River header follows the embed width and preserves the latest pin', async ({ page }) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const app = page.locator('#embed');
  const width = (px: number) => app.evaluate((el, w) => (el.style.width = `${w}px`), px);
  const header = app.locator('.river-panel .panel-head');
  const call = header.getByRole('button', { name: 'View call', exact: true });
  const item = header.getByRole('button', { name: 'View item', exact: true });
  const clear = header.getByRole('button', { name: 'Clear selected item', exact: true });
  const follow = app.getByRole('button', { name: 'Follow latest' });
  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((theme) => window.highwaterHarness.setTheme(theme), theme);
    await width(1200);
    await expect(call).toHaveCount(0);
    const disabled = await checkClearStyle(clear, false);
    await captureHeader(header, `embed-${theme}-disabled`);
    await width(420);
    await expect(call).toBeVisible();
    await expect(item).toHaveCount(0);
    await expect(clear).toHaveCount(0);
    await app.locator('.call-overview ol').getByRole('button', { name: 'retained tail' }).click();
    for (const px of [320, 390, 420]) {
      await width(px);
      await expect(header.locator('.mobile-view-details')).toHaveText([
        'View call ↓',
        'View item ↓',
      ]);
      await expect(item).toBeVisible();
      expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await captureHeader(header, `embed-${theme}-${px}`);
    }
    await call.press('Enter');
    await expect(app.locator('#pinned-call-summary')).toBeFocused();
    await expect(app.locator('#pinned-call-summary')).toBeInViewport();
    await expect(
      app.getByRole('button', { name: /Back to (latest call|call overview)/i }),
    ).toHaveCount(0);
    await item.click();
    await expect(app.locator('#selected-item-summary')).toBeFocused();
    await expect(app.locator('#selected-item-summary')).toBeInViewport();
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
    await width(1200);
    await expect(call).toHaveCount(0);
    await expect(item).toHaveCount(0);
    const enabled = await checkClearStyle(clear, true);
    expect(enabled.color).not.toBe(disabled.color);
    expect(enabled.borderColor).not.toBe(disabled.borderColor);
    await captureHeader(header, `embed-${theme}-enabled`);
    await clear.click();
    await expect(app.locator('#selected-item-summary')).toHaveCount(0);
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 4');
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
  }
});

test('a wide panel order keeps the details beside the chart and lifespans', async ({ page }) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans']);
  const app = page.locator('#embed');
  await app.evaluate((el) => {
    el.style.width = '1300px';
  });
  await expect(app.locator('#pinned-call-summary')).toBeVisible();
  await expect(app.locator('.call-section .lists.two-columns')).toBeVisible();
  // The width observer changes the height of the call section. Measure all four panels in one layout.
  const [call, chart, details, lifespans] = await app
    .locator('.exploration-grid')
    .evaluate((grid) =>
      ['.call-section', '.river-panel', '#inspector', '.lifespan-panel'].map((selector) => {
        const { x, y, width, height } = grid.querySelector(selector)!.getBoundingClientRect();
        return { x, y, width, height };
      }),
    );
  expect(call.width).toBeGreaterThan(chart.width);
  expect(details.x).toBeGreaterThan(chart.x + chart.width - 1);
  expect(details.y).toBeCloseTo(chart.y, 0);
  expect(lifespans.y).toBeGreaterThan(chart.y + chart.height - 1);
  expect(chart.y).toBeGreaterThan(call.y + call.height - 1);
});

async function expectNavigationAligned(app: Locator) {
  const centreY = (name: string) =>
    app.getByRole('button', { name, exact: true }).evaluate((el) => {
      const { top, height } = el.getBoundingClientRect();
      return top + height / 2;
    });

  for (const [left, right] of [
    ['Latest call', 'Fit all calls'],
    ['Item types', 'Visible calls'],
  ]) {
    const difference = Math.abs((await centreY(left)) - (await centreY(right)));
    expect(difference, `${left} and ${right} should be on the same row`).toBeLessThanOrEqual(1);
  }
}

test('the compact density shows the full River navigation from a narrower width', async ({
  page,
}) => {
  await open(page, undefined, 'compact');
  await page.setViewportSize({ width: 700, height: 900 });
  const app = page.locator('#embed');
  const setWidth = (width: number) =>
    app.evaluate((el, width) => {
      el.style.width = `${width}px`;
    }, width);
  const fitAll = app.getByRole('button', { name: 'Fit all calls' });

  await setWidth(400);
  const header = app.locator('.river-panel .panel-head');
  await expect(header.getByRole('button', { name: 'Copy view link' })).toHaveCount(0);
  await expect(header.getByRole('button', { name: /^View (call|item)$/ })).toHaveCount(0);
  await expect(header.getByRole('button', { name: /^Clear selected/ })).toHaveCount(0);
  const pin = app.getByRole('button', { name: 'Pin model call 2', exact: true });
  await pin.hover();
  await expect(header.locator('.panel-actions')).toBeHidden();
  await pin.press('Enter');
  await expect(header.getByRole('button', { name: 'View call' })).toBeVisible();
  const onSameRow = await header.evaluate((el) => {
    const [title, actions] = Array.from(el.children, (child) => child.getBoundingClientRect());
    return title.right <= actions.left && title.bottom > actions.top;
  });
  expect(onSameRow).toBe(true);

  // The session view is 24px narrower than the embed: 506px uses the menu.
  await setWidth(530);
  await expect(fitAll).toBeHidden();
  await setWidth(560);
  await expect(fitAll).toBeVisible();
  await expectNavigationAligned(app);
});

test('the compact panel uses two columns for call metrics only when they fit', async ({ page }) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  const app = page.locator('#embed');
  const metrics = app.locator('.call-details .essential-metrics');
  await expect(metrics).toBeVisible();
  for (const [width, columns] of [
    [400, 2],
    [320, 1],
  ]) {
    await app.evaluate((el, width) => {
      el.style.width = `${width}px`;
    }, width);
    await expect(metrics).toHaveCSS('grid-template-columns', columns === 2 ? /^\S+ \S+$/ : /^\S+$/);
  }
});

test('a narrow panel keeps view controls visible and puts zoom controls in a menu', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans']);
  await page.setViewportSize({ width: 460, height: 900 });
  const app = page.locator('#embed');
  await app.evaluate((el) => {
    el.style.width = '420px';
  });
  await expect(app.locator('.compact-metrics')).toBeVisible();
  const listColumns = () =>
    app
      .locator('.call-overview .lists')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(await listColumns()).toBe(1);
  await expect(app.locator('.primary-metrics')).toHaveCount(0);
  await expect(app.getByRole('button', { name: 'Chart help' })).toHaveText('?', {
    useInnerText: true,
  });
  await expect(app.getByRole('button', { name: 'Clear selected item' })).toHaveCount(0);
  await expect(app.getByRole('button', { name: 'View call', exact: true })).toBeVisible();

  const fitAll = app.getByRole('button', { name: 'Fit all calls' });
  await expect(fitAll).toBeHidden();
  await app.locator('summary', { hasText: 'Zoom' }).click();
  await expect(fitAll).toBeVisible();
  await app.getByRole('application', { name: 'Context River' }).focus();
  await page.keyboard.press('Escape');
  await expect(fitAll).toBeHidden();

  const itemTypes = app.getByRole('button', { name: 'Item types', exact: true });
  await expect(itemTypes).toBeVisible();
  await itemTypes.click();
  await expect(itemTypes).toHaveAttribute('aria-pressed', 'true');

  await page.evaluate(() => window.scrollTo(0, 0));
  const chartTop = await app
    .locator('.chart-frame')
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(chartTop).toBeLessThan(900);

  await page.setViewportSize({ width: 700, height: 900 });
  await app.evaluate((el) => {
    el.style.width = '575px';
  });
  await expect(app.getByRole('button', { name: 'Chart help' })).toHaveText('?', {
    useInnerText: true,
  });
  await expect(fitAll).toBeHidden();
  await app.evaluate((el) => {
    el.style.width = '600px';
  });
  await expect(fitAll).toBeVisible();
  await expectNavigationAligned(app);
  await expect(app.locator('.compact-metrics')).toBeVisible();
  expect(await listColumns()).toBe(1);
  await app.evaluate((el) => {
    el.style.width = '700px';
  });
  await expect(app.getByRole('button', { name: 'Chart help' })).not.toHaveText('?', {
    useInnerText: true,
  });
  await page.setViewportSize({ width: 900, height: 900 });
  await app.evaluate((el) => {
    el.style.width = '790px';
  });
  await page.waitForTimeout(100);
  await expect(app.locator('.compact-metrics')).toBeVisible();
  expect(await listColumns()).toBe(1);
  await app.evaluate((el) => {
    el.style.width = '840px';
  });
  await expect(app.locator('.primary-metrics')).toBeVisible();
  const figureRows = await app
    .locator('.primary-metrics > div')
    .evaluateAll((nodes) => new Set(nodes.map((node) => node.getBoundingClientRect().top)).size);
  expect(figureRows).toBe(1);
  await expect.poll(listColumns).toBe(2);
});

test('the compact bb panel uses smaller controls, List view, a lifespans filter menu and recent calls', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  await page.setViewportSize({ width: 460, height: 900 });
  const app = page.locator('#embed');
  await app.evaluate((el) => {
    el.style.width = '420px';
  });
  const viewCall = app.getByRole('button', { name: 'View call', exact: true });
  await expect(viewCall).toHaveText('View call ↓');
  expect((await viewCall.boundingBox())!.height).toBeLessThanOrEqual(25);
  await expect(viewCall).toHaveCSS('font-size', '12px');

  const scale = app.getByRole('group', { name: 'Vertical scale' });
  const display = app.getByRole('group', { name: 'River display' });
  await expect(scale).toBeVisible();
  await expect(display).toBeVisible();
  const rowGap = async () => {
    const scaleBox = (await scale.boundingBox())!;
    const displayBox = (await display.boundingBox())!;
    return displayBox.y - scaleBox.y - scaleBox.height;
  };
  await app.evaluate((el) => {
    el.style.width = '340px';
  });
  await expect.poll(rowGap).toBeGreaterThanOrEqual(8);
  const metrics = app.locator('.compact-metrics');
  await expect(metrics).toContainText('Peak context:');
  await expect(metrics).toContainText('Cost (USD):');
  const costHelp = metrics.getByRole('button', { name: 'About session cost' });
  await costHelp.press('Enter');
  await expect(metrics.locator('#session-cost-note')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(costHelp).toBeFocused();
  expect(await metrics.evaluate((row) => row.scrollWidth <= row.clientWidth)).toBe(true);
  // Where the full navigation returns, the toggles share a row. They need more width with
  // Linux fonts than with macOS fonts.
  await page.setViewportSize({ width: 600, height: 900 });
  await app.evaluate((el) => {
    el.style.width = '560px';
  });
  await expect.poll(rowGap).toBeLessThan(0);
  await page.setViewportSize({ width: 460, height: 900 });
  await app.evaluate((el) => {
    el.style.width = '420px';
  });

  const long = sessionScenario('longSession');
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  const last = long.modelCalls[long.modelCalls.length - 1].index;
  const range = app.getByTestId('visible-call-range');
  await expect(range).toContainText(`–${last}`);
  await expect(range).not.toContainText('Showing 1–');
  await expect(range).not.toContainText('Showing all');

  await app.getByRole('tab', { name: 'Composition' }).click();
  await expect(app.getByRole('button', { name: 'List', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await app.getByRole('button', { name: 'Treemap', exact: true }).click();
  await expect(app.getByRole('button', { name: 'Treemap', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const lifespans = app.locator('.lifespan-panel');
  await lifespans.locator('summary').first().click();
  const kind = lifespans.getByRole('combobox', { name: 'Filter by item type' });
  await expect(kind).toBeHidden();
  await lifespans.locator('summary', { hasText: 'Filter and sort' }).click();
  await expect(kind).toBeVisible();
  await kind.selectOption({ index: 1 });
  await page.keyboard.press('Escape');
  await expect(lifespans.locator('summary', { hasText: 'Filter and sort (1)' })).toBeVisible();
  const columns = await lifespans
    .locator('.row')
    .first()
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(1);
});

test('a host can start the River on Visible calls, and a stored choice wins', async ({ page }) => {
  await page.addInitScript(() => {
    window.highwaterVerticalScale = 'visible';
  });
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans']);
  const app = page.locator('#embed');
  const visible = app.locator('button[aria-pressed]', { hasText: 'Visible calls' });
  await expect(visible).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() =>
    localStorage.setItem(
      'test.highwater.presentation',
      JSON.stringify({ version: 1, river: { verticalScale: 'session' } }),
    ),
  );
  await page.reload();
  await expect(app.getByRole('application', { name: 'Context River' })).toBeVisible();
  await expect(app.locator('button[aria-pressed]', { hasText: 'Session scale' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('chart help in a narrow panel closes with its button, Escape or an outside click', async ({
  page,
}) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  await page.setViewportSize({ width: 1200, height: 900 });
  const app = page.locator('#embed');
  await app.evaluate((el) => {
    el.style.width = '420px';
  });
  const trigger = app.getByRole('button', { name: 'Chart help' });
  const help = app.getByRole('group', { name: 'Chart help' });
  const closeButton = app.getByRole('button', { name: 'Close help' });

  await trigger.click();
  await expect(help).toBeVisible();
  await expect(closeButton).toBeFocused();
  const panel = (await app.boundingBox())!;
  const popover = (await app.locator('.help-popover').boundingBox())!;
  expect(popover.x).toBeGreaterThanOrEqual(panel.x);
  expect(popover.x + popover.width).toBeLessThanOrEqual(panel.x + panel.width);
  await closeButton.click();
  await expect(help).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await app.getByRole('tab', { name: 'River', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();

  await trigger.click();
  await page.mouse.click(panel.x + panel.width + 100, 400);
  await expect(help).toBeHidden();
});

test('legends stay in view while a zoomed chart is scrolled to recent calls', async ({ page }) => {
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  await page.setViewportSize({ width: 460, height: 900 });
  const app = page.locator('#embed');
  await app.evaluate((el) => {
    el.style.width = '420px';
  });
  // Reported input on every call gives the input reference legend something to compare.
  const long = sessionScenario('longSession');
  for (const call of long.modelCalls) {
    call.reportedPromptTokens = (call.tokenAnalysis.calculatedVisibleTokens ?? 0) + 1000;
    call.reportedUsageCompleteness = 'complete';
    call.usage = { ...call.usage, input: call.reportedPromptTokens, cacheRead: 0, cacheWrite: 0 };
  }
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(long),
  );
  const scroller = app.locator('.river-scroll');
  await expect.poll(() => scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  const inView = async (selector: string) => {
    const area = (await scroller.boundingBox())!;
    const legend = (await app.locator(selector).boundingBox())!;
    return legend.x >= area.x - 1 && legend.x + legend.width <= area.x + area.width + 1;
  };
  await expect(app.locator('.input-reference-legend')).toBeVisible();
  expect(await inView('.input-reference-legend')).toBe(true);
  await app.getByRole('button', { name: 'Item types', exact: true }).click();
  await expect(app.locator('.group-type-legend')).toBeVisible();
  expect(await inView('.group-type-legend')).toBe(true);
});

for (const status of ['unfinished', 'completed'] as const) {
  test(`turn layout embed ${status}`, async ({ page }) => {
    test.skip(integrated, 'This layout regression uses generated mocked data.');
    const analysis = testAnalysis();
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 4,
        prompt: 'Run the tests',
        durationMs: 2000,
        status,
        combinedCalls: false,
      },
    ];
    await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
    await page.evaluate(
      (analysis) => window.highwaterHarness.replace(analysis),
      toWireAnalysis(analysis),
    );
    const turn = page.getByRole('region', { name: 'Turn', exact: true });
    await expect(turn).toContainText(
      status === 'unfinished' ? 'In progress or no end recorded' : 'Completed',
    );
    if (status === 'unfinished') await checkTurnLayout(turn);
    await turn.screenshot({ path: '../target/turn-embed-' + status + '.png' });
  });
}

test('bb starting message in compact embed', async ({ page }) => {
  const analysis = testAnalysis();
  const item = analysis.contextItems[0];
  item.preview = {
    text: '[bb system]\n\n@thread:thr_example completed:\n\nWorktree: `/synthetic/project`\n\nBranch: `example`',
    kind: 'text',
    truncated: false,
  };
  item.label = 'User · [bb system] @thread:thr_example completed:';
  analysis.turns = [
    {
      firstCall: 1,
      lastCall: 4,
      prompt: '[bb system] @thread:thr_example completed:',
      promptItemId: item.id,
      durationMs: 2000,
      status: 'completed',
      combinedCalls: false,
    },
  ];
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(analysis),
  );
  const turn = page.getByRole('region', { name: 'Turn', exact: true });
  await expect(turn).toContainText('Worktree:');
  const prompt = turn.getByRole('button', { name: '[bb system] @thread:thr_example completed:' });
  await prompt.hover();
  await expect(prompt).toHaveCSS('text-decoration-line', 'underline');
  await page.mouse.move(0, 0);
  await prompt.focus();
  await expect(prompt).toHaveCSS('outline-style', 'solid');
  await turn.screenshot({ path: '../target/bb-turn-tag-review.png' });
  await prompt.click();
});

test('long typed prompt can be expanded in the compact embed', async ({ page }) => {
  const analysis = testAnalysis();
  const prompt = 'First line\nSecond line\nThird line\nFourth line\nLast line';
  const item = analysis.contextItems[0];
  item.preview = { text: 'Added context', kind: 'text', truncated: false };
  item.label = 'User · First line';
  analysis.turns = [
    {
      firstCall: 1,
      lastCall: 4,
      prompt,
      promptIsTyped: true,
      promptItemId: item.id,
      durationMs: 2000,
      status: 'completed',
      combinedCalls: false,
    },
  ];
  await open(page, ['summary', 'call', 'chart', 'details', 'lifespans'], 'compact');
  await page.evaluate(
    (analysis) => window.highwaterHarness.replace(analysis),
    toWireAnalysis(analysis),
  );
  const turn = page.getByRole('region', { name: 'Turn', exact: true });
  const text = turn.getByRole('button', { name: 'Show starting message' }).locator('.typed');
  await expect(text).toHaveCSS('-webkit-line-clamp', '3');
  const collapsed = await text.evaluate((element) => element.clientHeight);
  await turn.getByRole('button', { name: 'Show more' }).click();
  expect(await text.evaluate((element) => element.clientHeight)).toBeGreaterThan(collapsed);
  await turn.getByRole('button', { name: 'Show less' }).click();
  await expect(text).toHaveCSS('-webkit-line-clamp', '3');
  await expect(turn.getByText('Added context')).toHaveCount(0);
  await turn.screenshot({ path: '../target/bb-turn-long-review.png' });
});

for (const density of ['standard', 'compact'] as const) {
  test(`turn navigation and River marks ${density}`, async ({ page }) => {
    await open(page, ['summary', 'call', 'chart', 'details'], density);
    await page.evaluate(async () => {
      const analysis = window.highwaterPayload!;
      const item = analysis.contextItems.find((item) => item.kind === 'userMessage')!;
      item.label = 'User · Second turn';
      analysis.turns = [
        {
          firstCall: 1,
          lastCall: 2,
          prompt: 'First turn',
          durationMs: null,
          status: 'completed',
          combinedCalls: false,
        },
        {
          firstCall: 3,
          lastCall: 4,
          prompt: 'Second turn\nThis detail does not belong in the tooltip.',
          promptItemId: item.id,
          promptIsTyped: true,
          durationMs: null,
          status: 'completed',
          combinedCalls: false,
        },
      ];
      window.highwaterHarness.replace(analysis);
    });
    await page.setViewportSize({ width: density === 'compact' ? 380 : 1400, height: 1100 });
    const app = page.locator('#embed');
    if (density === 'standard')
      await app.evaluate((el) => {
        el.style.width = '1300px';
        el.style.maxWidth = 'none';
      });
    await expect(app.locator('.turn-boundary')).toHaveCount(2);
    await app.getByRole('button', { name: 'First call', exact: true }).click();
    await expect(app.locator('.turn-shading')).toHaveCount(1);
    await app.getByRole('button', { name: 'Next turn', exact: true }).click();
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 3');
    await app.getByRole('button', { name: 'Previous turn', exact: true }).focus();
    for (const [key, call] of [
      ['Shift+ArrowLeft', 1],
      ['Shift+ArrowRight', 3],
      ['H', 1],
      ['L', 3],
    ] as const) {
      const step = app.getByRole('button', {
        name: call === 1 ? 'Previous turn' : 'Next turn',
        exact: true,
      });
      await step.focus();
      await expect(step).toBeFocused();
      await page.keyboard.press(key);
      await expect(app.locator('#pinned-call-summary')).toHaveText(`Pinned call ${call}`);
    }
    const callNumber = app.getByRole('spinbutton', { name: 'Call number' });
    await callNumber.focus();
    await page.keyboard.press('H');
    await page.keyboard.press('L');
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 3');
    await app.evaluate((el) => {
      const input = document.createElement('input');
      input.id = 'turn-test-input';
      el.append(input);
    });
    await app.locator('#turn-test-input').focus();
    await page.keyboard.press('H');
    await page.keyboard.press('L');
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 3');
    await app.locator('#turn-test-input').evaluate((el) => el.remove());
    const hit = app.locator('.turn-boundary-hit').last();
    await expect(hit.locator('title')).toHaveText('Second turn');
    await expect(hit).toHaveAttribute('width', '10');
    await expect(hit).toHaveAttribute('height', '10');
    await hit.hover();
    await expect(hit).toBeVisible();
    if (process.env.HIGHWATER_TURN_SCREENSHOTS) {
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `../target/turn-tick-hover-${density}.png`, fullPage: true });
    }
    await app.getByRole('button', { name: 'First call', exact: true }).click();
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 1');
    await app.getByRole('button', { name: 'Pin model call 3', exact: true }).click();
    await expect(app.locator('#pinned-call-summary')).toHaveText('Pinned call 3');
    const tops = await app
      .locator('.step-call')
      .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    if (process.env.HIGHWATER_TURN_SCREENSHOTS)
      await page.screenshot({ path: `../target/turn-river-${density}.png`, fullPage: true });
  });
}

test('resolved completion mentions at compact density', async ({ page }) => {
  await page.addInitScript(() => {
    window.highwaterThreadLabels = { thr_worker: 'Whole-turn figures' };
  });
  await open(page, ['summary', 'call', 'chart', 'details'], 'compact');
  await page.evaluate(() => {
    const analysis = window.highwaterPayload;
    const item = analysis.contextItems.find((item) => item.kind === 'userMessage')!;
    item.label = '[bb system] @thread:thr_worker completed:';
    item.preview = {
      kind: 'text',
      text: '[bb system]\n@thread:thr_worker completed:\nWorker finished.',
      truncated: false,
    };
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: analysis.modelCalls.length,
        prompt: item.label,
        promptItemId: item.id,
        durationMs: null,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    window.highwaterHarness.replace(analysis);
  });
  const app = page.locator('#embed');
  const prompt = app
    .locator('.turn')
    .getByRole('button', { name: '[bb system] “Whole-turn figures” completed:', exact: true })
    .first();
  await expect(prompt).toBeVisible();
  await app.locator('.turn').screenshot({ path: '../target/thread-title-turn.png' });
  await expect(prompt.locator('button')).toHaveCount(0);
  await prompt.click();
  await app
    .locator('summary')
    .filter({ hasText: /^Content preview$/ })
    .click();
  await expect(app.locator('button[title="thr_worker"]').first()).toBeVisible();
  await app.screenshot({ path: '../target/thread-title-inspector.png' });
  await app.locator('button[title="thr_worker"]').first().click();
  expect(await page.evaluate(() => window.highwaterOpenedThreads)).toEqual(['thr_worker']);
  await app.getByRole('button', { name: 'Close context item', exact: true }).click();
  await app.evaluate((element) => {
    element.style.width = '1200px';
    element.style.maxWidth = 'none';
  });
  await app.getByRole('button', { name: 'Items', exact: true }).click();
  await app
    .locator('.ribbon-hit[aria-label*="Whole-turn figures"]')
    .first()
    .dispatchEvent('pointerenter', { clientX: 180, clientY: 580 });
  await expect(app.locator('.item-hover-card')).toBeVisible();
  await app.screenshot({ path: '../target/thread-title-river.png' });
});
