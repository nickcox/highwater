import { expect, type Page } from '@playwright/test';

export async function stopClock(page: Page) {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  // A response event precedes JSON consumption. Count through json() so the next
  // browser task also sees any follow-up report requested by the status handler.
  await page.addInitScript(() => {
    const fetch = window.fetch;
    const state = { pending: 0 };
    Object.assign(window, { homeRequests: state });
    window.fetch = async (...args) => {
      if (!/^\/api\/(statistics|sessions)$/.test(String(args[0]))) return fetch(...args);
      state.pending++;
      try {
        const response = await fetch(...args);
        // Except for 304s, the count only falls when the caller reads the body as JSON.
        if (response.status === 304) state.pending--;
        else {
          const json = response.json.bind(response);
          response.json = () => json().finally(() => state.pending--);
        }
        return response;
      } catch (error) {
        state.pending--;
        throw error;
      }
    };
  });
}

export async function settleHome(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { homeRequests: { pending: number } }).homeRequests.pending,
      ),
    )
    .toBe(0);
}

export async function advanceTime(page: Page, milliseconds: number) {
  await settleHome(page);
  while (milliseconds > 0) {
    const step = Math.min(milliseconds, 1000);
    await page.clock.runFor(step);
    await settleHome(page);
    milliseconds -= step;
  }
}
