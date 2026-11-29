import { expect, type Locator } from '@playwright/test';

export async function checkTurnLayout(turn: Locator): Promise<void> {
  await expect(turn).toBeVisible();
  const geometry = await turn.evaluate((element) => {
    const status = element.querySelector('.status')!.getBoundingClientRect();
    const button = element.querySelector('.status-group button')!.getBoundingClientRect();
    const values = [...element.querySelectorAll('dd')].map(
      (node) => node.getBoundingClientRect().top,
    );
    const labels = [...element.querySelectorAll('dt')].map((node) => ({
      height: node.getBoundingClientRect().height,
      lineHeight: parseFloat(getComputedStyle(node).lineHeight),
    }));
    return { gap: button.left - status.right, values, labels };
  });
  expect(geometry.gap).toBeGreaterThanOrEqual(0);
  expect(geometry.gap).toBeLessThan(16);
  expect(Math.max(...geometry.values) - Math.min(...geometry.values)).toBeLessThanOrEqual(1);
  for (const label of geometry.labels) expect(label.height).toBeLessThanOrEqual(label.lineHeight);
}
