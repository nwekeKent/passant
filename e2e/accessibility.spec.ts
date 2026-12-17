import AxeBuilder from '@axe-core/playwright';

import { board, expect, openSample, pasteGame, test } from './app';

test('no page has accessibility problems, in either theme', async ({
  page,
}) => {
  test.slow();
  await openSample(page);
  await page.getByRole('button', { name: '3.Bc4' }).first().click();
  await board(page).waitFor();
  const reader = new URL(page.url());
  await page.getByRole('button', { name: 'Save position' }).click();
  await page.getByRole('dialog').getByLabel('Title').fill('The pin');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Save position' })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await pasteGame(page);
  const game = new URL(page.url()).pathname;

  for (const theme of ['Light', 'Dark']) {
    await page.goto('/settings');
    await page.getByText(theme, { exact: true }).click();
    for (const path of [
      '/',
      '/study',
      '/study/session',
      '/study/puzzles?level=beginner',
      '/analysis',
      '/analysis/new',
      '/analysis/import',
      game,
      '/books',
      '/books/1',
      '/books/1/paste',
      reader.pathname + reader.search,
      '/notes',
      '/settings',
    ]) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await page.waitForTimeout(250);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id, nodes }) => ({
          theme,
          path,
          id,
          where: nodes.map((node) => node.target.join(' ')).slice(0, 5),
        })),
      ).toEqual([]);
    }
  }
});

test('a game can be read and a position saved with the keyboard alone', async ({
  page,
}) => {
  const { keyboard } = page;
  /** Tab until the focus is on this. */
  const tabTo = async (name: string | RegExp) => {
    for (let i = 0; i < 80; i++) {
      await keyboard.press('Tab');
      const at = page.locator(':focus');
      const label = await at.evaluate(
        (element: HTMLInputElement) =>
          element.getAttribute('aria-label') ??
          element.labels?.[0]?.textContent ??
          element.textContent ??
          '',
      );
      if (typeof name === 'string' ? label.trim() === name : name.test(label)) {
        // Focus is always visible.
        const drawn = await at.evaluate((element) => {
          const { outlineStyle, boxShadow } = getComputedStyle(element);
          return outlineStyle !== 'none' || boxShadow !== 'none';
        });
        expect({ name, drawn }).toEqual({ name, drawn: true });
        return;
      }
    }
    throw new Error(`Tab never reached ${name}`);
  };

  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Skip to content');
  await keyboard.press('Enter');
  await tabTo('Open the sample');
  await keyboard.press('Enter');

  await page.getByRole('button', { name: '1.e4' }).first().waitFor();
  await tabTo('1.e4');
  await keyboard.press('Enter');
  const shown = (move: RegExp) =>
    expect(board(page).getByRole('img', { name: move })).toBeVisible();
  await shown(/After 1\.e4/);
  await keyboard.press('ArrowRight');
  await shown(/After 1…e5/);
  await expect(page.getByTestId('live-region')).toContainText('e5');
  await keyboard.press('End');
  await shown(/After 7\.Nd5/);
  await keyboard.press('Home');
  await shown(/Start/);

  // Past the rest of the book's moves.
  await keyboard.press('b');
  await tabTo('Save position');
  await keyboard.press('Enter');
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.locator(':focus')).toHaveText('Save position');

  // Out of sight for everyone else.
  const typed = page.getByLabel('Type a move');
  expect((await typed.locator('..').boundingBox())!.width).toBeLessThan(2);
  await tabTo('Type a move');
  expect((await typed.boundingBox())!.width).toBeGreaterThan(50);
  await keyboard.type('e4');
  await keyboard.press('Enter');
  await shown(/After 1\.e4/);
  await page.getByRole('button', { name: 'Play', exact: true }).focus();
  await keyboard.press('b');
  await expect(page.locator(':focus')).toHaveText('1.e4');
});
