import { board, book, expect, openSample, pasteGame, test } from './app';

test.skip(({ isMobile }) => !isMobile, 'for phones');

test('the board stays on top while the book scrolls', async ({ page }) => {
  await openSample(page);
  await book(page).getByRole('button', { name: '3.Bc4' }).first().click();
  const pieces = board(page).getByRole('img', { name: /After 3\.Bc4/ });
  await expect(pieces).toBeInViewport({ ratio: 0.99 });
  const text = await book(page).boundingBox();
  const at = (await pieces.boundingBox())!;
  expect(at.y).toBeLessThan(text!.y);
  expect(at.width).toBeGreaterThan(250);

  const last = book(page).getByRole('button', { name: '23.Be7#' });
  await last.scrollIntoViewIfNeeded();
  await expect(pieces).toBeInViewport({ ratio: 0.99 });
  await last.click();
  await expect(
    board(page).getByRole('img', { name: /After 23\.Be7/ }),
  ).toBeInViewport({ ratio: 0.99 });
  await expect(last).toBeInViewport();
});

test('every tab fits and its controls are big enough', async ({ page }) => {
  await openSample(page);
  await pasteGame(page);
  const game = new URL(page.url()).pathname;
  for (const path of [
    '/',
    '/study',
    '/study/puzzles?level=beginner',
    '/analysis',
    '/analysis/new',
    game,
    '/books',
    '/books/1',
    '/books/1/read',
    '/books/1/paste',
    '/notes',
    '/settings',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(300);
    const { overflow, small } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      small: [...document.querySelectorAll('button, select, input')]
        .filter((element) => {
          const { width, height } = element.getBoundingClientRect();
          const label = element.closest('label')?.getBoundingClientRect();
          // Moves are part of the text, and so as tall as its lines.
          const inText = element.closest(
            'article, [role=group][aria-label=Moves]',
          );
          return (
            width > 1 && !inText && Math.max(height, label?.height ?? 0) < 43
          );
        })
        .map(
          (e) =>
            `${e.tagName} ${e.getAttribute('aria-label') ?? e.textContent}`,
        ),
    }));
    expect({ path, overflow, small }).toEqual({ path, overflow: 0, small: [] });
  }
});
