import { expect, type Locator } from '@playwright/test';

export async function checkClearStyle(clear: Locator, enabled: boolean) {
  await expect(clear).toBeEnabled({ enabled });
  await clear.page().mouse.move(0, 0);
  const style = () =>
    clear.evaluate((el) => {
      const { color, borderColor, backgroundColor, cursor } = getComputedStyle(el);
      return { color, borderColor, backgroundColor, cursor };
    });
  const normal = await style();
  expect(normal.cursor).toBe(enabled ? 'pointer' : 'default');
  await clear.hover();
  const hovered = await style();
  if (enabled) expect(hovered.backgroundColor).not.toBe(normal.backgroundColor);
  else expect(hovered).toEqual(normal);
  await clear.page().mouse.move(0, 0);
  return normal;
}

export async function captureHeader(header: Locator, name: string) {
  const dir = process.env.HIGHWATER_BASELINE_SCREENSHOTS;
  if (dir) await header.screenshot({ path: `${dir}/${name}.png` });
}
