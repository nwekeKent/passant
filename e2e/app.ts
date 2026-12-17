import { expect, test as base, type Page } from '@playwright/test';

/**
 * Every test fails if the app logs an error or asks another site for anything
 * (CLAUDE.md, rule 2). `outside` lists requests a test expects,
 * and with `refusals` the browser may note that some were turned down.
 */
export const test = base.extend<{
  outside: string[];
  refusals: boolean;
  watch: void;
}>({
  outside: [[], { option: true }],
  refusals: [false, { option: true }],
  watch: [
    async ({ page, outside, refusals, baseURL }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        const text = message.text();
        if (refusals && text.startsWith('Failed to load resource')) return;
        problems.push(text);
      });
      page.on('request', (request) => {
        const url = request.url();
        if (url.startsWith(baseURL!) || /^(blob|data):/.test(url)) return;
        if (outside.includes(new URL(url).host)) return;
        problems.push(`asked for ${url}`);
      });
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const book = (page: Page) => page.getByRole('region', { name: 'Book' });
export const board = (page: Page) =>
  page.getByRole('region', { name: 'Board' });

export async function openSample(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open the sample' }).click();
  await expect(
    book(page).getByRole('button', { name: '1.e4' }).first(),
  ).toBeVisible();
}

/** Wait until the app is stored for offline use. */
export async function stored(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The page that installed it is only served by it after a reload.
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
}

export async function tomorrow(page: Page) {
  await page.clock.setSystemTime(Date.now() + 25 * 3_600_000);
}

export async function pasteGame(page: Page) {
  await page.goto('/analysis/new');
  await page
    .getByLabel('PGN or moves')
    .fill('[White "Reti"]\n[Black "Tartakower"]\n\n1. e4 c6 2. d4 d5 3. Nc3 *');
  await page.getByRole('button', { name: 'Open on the board' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Reti');
}
