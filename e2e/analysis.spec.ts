import { expect, pasteGame, test } from './app';

test.use({ outside: ['lichess.org'] });

test('a pasted game with the engine', async ({ page }) => {
  // Nothing leaves the machine during tests.
  await page.route('https://lichess.org/**', (route) =>
    route.fulfill({
      // An evaluation too shallow to replace the local one.
      json: { depth: 1, pvs: [{ moves: 'd5e4', cp: 10 }] },
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await pasteGame(page);
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
  // Off until it's asked for.
  await expect(page.getByText(/depth \d+/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Show engine' }).click();
  await expect(page.getByText(/depth \d+ · [2-4] threads/)).toBeVisible({
    timeout: 30_000,
  });
});
