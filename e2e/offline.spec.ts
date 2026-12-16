import {
  board,
  book,
  expect,
  openSample,
  pasteGame,
  stored,
  test,
} from './app';

test('works without a connection after the first visit', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await stored(page);
  await context.setOffline(true);

  // Pages that were never opened while connected.
  await openSample(page);
  await book(page).getByRole('button', { name: '3.Bc4' }).first().click();
  await board(page).getByRole('button', { name: 'Save position' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Title').fill('Saved offline');
  await sheet.getByRole('button', { name: 'Save position' }).click();
  await expect(sheet).toBeHidden();
  await page.goto('/notes');
  await expect(page.getByText('Saved offline').first()).toBeVisible();

  await page.goto('/study/puzzles?level=beginner');
  await expect(page.getByLabel('Type a move')).toBeVisible();

  await pasteGame(page);
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
  await page.getByRole('button', { name: 'Show engine' }).click();
  await expect(page.getByText(/depth \d+ · \d+ threads/)).toBeVisible({
    timeout: 30_000,
  });
});

test('can be installed', async ({ page, request }) => {
  await page.goto('/');
  const href = await page
    .locator('link[rel=manifest]')
    .evaluate((link: HTMLLinkElement) => link.href);
  const manifest = (await (await request.get(href)).json()) as {
    display: string;
    icons: { src: string; sizes: string }[];
  };
  expect(manifest.display).toBe('standalone');
  for (const { src } of manifest.icons) {
    const icon = await request.get(src);
    expect(icon.headers()['content-type']).toBe('image/png');
  }
});
