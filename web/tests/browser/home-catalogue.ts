import { expect, type Page } from '@playwright/test';

export async function showAgent(page: Page, label: string) {
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByLabel('Sessions to show').selectOption('all');
  const agent = page.getByRole('combobox', { name: 'Agent' });
  await expect(agent).toHaveValue('');
  await agent.selectOption({ label });
  await expect(agent.locator('option:checked')).toHaveText(label);
}

export async function chooseSession(page: Page, id: string) {
  await page.locator(`[data-session-control="title:${id}"]`).click();
  await expect(page.locator('.session-label')).toHaveAttribute('data-session-id', id);
}

export async function openCatalogueWithoutStatistics(page: Page) {
  await page.route('**/api/statistics', (route) =>
    route.fulfill({ status: 503, json: { error: 'unavailable' } }),
  );
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  return page.getByRole('region', { name: 'Session browser' });
}
