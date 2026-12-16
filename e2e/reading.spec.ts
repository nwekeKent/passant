import { board, book, expect, openSample, test, tomorrow } from './app';

test('sample chapter: read, guess, save a position and review it', async ({
  page,
}) => {
  await openSample(page);
  await book(page).getByRole('button', { name: '3.Bc4' }).first().click();
  await expect(page).toHaveURL(/example=\d+/);
  await expect(
    board(page).getByRole('img', { name: /After 3\.Bc4/ }),
  ).toBeVisible();

  // Guess the move: the rest of the game is hidden until it's found.
  await page.getByRole('button', { name: 'Guess the move' }).click();
  await expect(board(page)).toContainText('what does Black play?');
  await expect(book(page).getByRole('button', { name: '5.Nxe5' })).toHaveCount(
    0,
  );
  await page.getByLabel('Type a move').fill('Bg4');
  await page.keyboard.press('Enter');
  await expect(board(page)).toContainText("That's the book move");
  await page.getByRole('button', { name: 'Stop guessing' }).click();

  // Save it with a practice card for the next move in the book.
  await board(page).getByRole('button', { name: 'Save position' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Title').fill('The pin');
  await sheet.getByLabel('Make a practice card').check();
  await expect(sheet.getByLabel('Move to find')).toHaveValue('Nc3');
  await sheet.getByRole('button', { name: 'Save position' }).click();
  await expect(sheet).toBeHidden();

  await tomorrow(page);
  await page.goto('/study');
  await expect(page.getByText('1 due today')).toBeVisible();
  await page.getByRole('link', { name: 'Start studying' }).click();
  await expect(page.getByText('The pin')).toHaveCount(0);
  await page.getByLabel('Type a move').fill('Nc3');
  await page.keyboard.press('Enter');
  await expect(page.getByText('The pin')).toBeVisible();
  await page.keyboard.press('3');
  await expect(page.getByText('Done for today')).toBeVisible();
});

test('paste: fix a move that cannot be read, then add the rest', async ({
  page,
}) => {
  await page.goto('/books');
  await page
    .getByRole('button', { name: 'Paste without a file' })
    .first()
    .click();
  await page.getByLabel('Book title').fill('My System');
  await page.getByRole('button', { name: 'Create book' }).click();
  await page
    .getByLabel('Moves from the book')
    .fill('1.e4 e5 2.Nf3 Nc6 3.Bb9 a6 4.Ba4');
  const add = page.getByRole('button', { name: /and keep reading/ });
  await page.getByLabel('Type the move').fill('Bb5');
  await page.getByRole('button', { name: 'Use this' }).click();
  await expect(add).toHaveText('Add 7 moves and keep reading');
  await add.click();
  await expect(page.getByRole('img', { name: /After/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ba4/ }).first()).toBeVisible();
});
