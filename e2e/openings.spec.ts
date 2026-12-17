import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, openSample, pasteGame, stored, test } from './app';

const NOW = new Date(2026, 11, 17, 12).getTime();
const DAY = 86_400_000;

/** A table of the app's database. */
const rows = <T = unknown>(page: Page, table: string) =>
  page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open('passant');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction(name).objectStore(name).getAll();
          all.onsuccess = () => {
            open.result.close();
            resolve(all.result);
          };
        };
      }),
    table,
  ) as Promise<T[]>;

/** Play a move by typing it, once it's your turn. */
async function playMove(page: Page, san: string) {
  const input = page.getByLabel('Type a move');
  await input.fill(san);
  await input.press('Enter');
}

async function learn(page: Page, opening: string, ...lines: RegExp[]) {
  await page.goto(`/study/openings/${opening}`);
  for (const name of lines) {
    await page.getByRole('checkbox', { name }).first().check();
  }
  await page.getByRole('button', { name: /^Learn \d/ }).click();
  await expect(
    page.getByRole('link', { name: 'Play it from memory' }),
  ).toBeVisible();
}

test('choose an opening, go through it, play it, then practise it', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.clock.install({ time: NOW });
  await page.goto('/study');
  await page.getByRole('link', { name: 'Choose an opening' }).click();
  await page.getByRole('link', { name: 'Scotch Game For White' }).click();
  await page.getByRole('checkbox', { name: /swap on c6/ }).check();
  await page
    .getByRole('checkbox', { name: /Four Knights/ })
    .first()
    .check();
  await page.getByRole('button', { name: 'Learn 2 lines' }).click();

  // Go through it.
  await page.getByRole('link', { name: 'Play it from memory' }).waitFor();
  await expect(page.getByText('Use the extra space')).toBeVisible();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Opens the centre straight')).toBeVisible();

  // From memory: nothing on the page gives it away.
  await page.getByRole('link', { name: 'Play it from memory' }).click();
  await expect(page.getByText('Play the line from memory.')).toBeVisible();
  await expect(page.getByText(/Nf3/)).toHaveCount(0);
  // The line's name would: "swap on c6".
  const main = page.getByRole('main');
  await expect(main.getByText(/Scotch/)).toHaveCount(0);
  await playMove(page, 'd4');
  await expect(page.getByText("isn't the move")).toBeVisible();
  await page.clock.runFor(1000);
  for (const san of ['e4', 'Nf3', 'd4', 'Nxd4', 'Nxc6', 'Qf3']) {
    await playMove(page, san);
    await page.clock.runFor(600);
  }
  await expect(page.getByText('Some moves needed a second try')).toBeVisible();
  await expect(main.getByText(/Scotch Game/)).toBeVisible();

  // The next day.
  await page.clock.setSystemTime(NOW + DAY);
  await page.goto('/study');
  await expect(page.getByText(/opening moves, about/)).toBeVisible();
  await page.getByRole('link', { name: 'Start studying' }).click();
  await expect(main.getByText('A move from your openings')).toBeVisible();
  await expect(main.getByText(/Scotch/)).toHaveCount(0);
  await playMove(page, 'e4');
  await expect(main.getByText('Scotch Game: Four Knights')).toBeVisible();
  await page.keyboard.press('3');
  await expect(main.getByText('So far: 1.e4 e5')).toBeVisible();
  expect(await rows(page, 'reviews')).toHaveLength(1);
});

test('two lines that part ways: either move is right', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await learn(page, 'italian-game', /Quiet Italian/, /Opening the centre/);
  const cards = await rows<{ answer: string; alsoGood?: string[] }>(
    page,
    'cards',
  );
  expect(cards.filter((c) => c.alsoGood)).toMatchObject([
    { alsoGood: [expect.any(String)] },
  ]);

  // One of them goes, with only its own cards.
  await page.getByRole('button', { name: 'Stop learning this line' }).click();
  await page
    .getByRole('button', { name: 'Stop learning', exact: true })
    .click();
  await expect(page.getByText(/Stopped learning/)).toBeVisible();
  const left = await rows<{ alsoGood?: string[] }>(page, 'cards');
  expect(left.length).toBeLessThan(cards.length);
  expect(left.filter((c) => c.alsoGood)).toEqual([]);
});

test('find a named line, and play Black', async ({ page }) => {
  await page.goto('/study/openings');
  await page.getByLabel('Search by name').fill('grunfeld exchange');
  await page.getByRole('link', { name: /^Grünfeld Defense/ }).click();
  await expect(page.getByLabel('You play')).toHaveValue('black');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: 'Learn 1 line' }).click();
  await page.getByRole('link', { name: 'Play it from memory' }).click();
  // White moves first by itself.
  await expect(page.getByText('Play the line from memory.')).toBeVisible();
  await playMove(page, 'Nf6');
  await expect(page.getByText('✓ Right. What next?')).toBeVisible();
});

test('practise a line from a game', async ({ page }) => {
  await pasteGame(page);
  const button = page.getByRole('button', { name: 'Practise this line' });
  await page.keyboard.press('Home');
  await expect(button).toBeDisabled();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await button.click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('1.e4 c6 2.d4 d5')).toBeVisible();
  await expect(sheet.getByLabel('Name')).toHaveValue(/Caro-Kann/);
  await sheet.getByLabel('Black').check();
  await sheet.getByRole('button', { name: 'Learn this line' }).click();
  await expect(
    page.getByRole('link', { name: 'Play it from memory' }),
  ).toBeVisible();
  expect(await rows(page, 'lines')).toMatchObject([
    { side: 'black', moves: ['e4', 'c6', 'd4', 'd5'] },
  ]);
});

test('practise a line from a book, but not while guessing', async ({
  page,
}) => {
  await openSample(page);
  await page.getByRole('button', { name: '1.e4' }).first().click();
  const button = page.getByRole('button', { name: 'Practise this line' });
  await expect(button).toBeVisible();
  await page.getByRole('button', { name: 'Guess the move' }).click();
  await expect(button).toHaveCount(0);
});

test('choose and learn an opening offline', async ({ page, context }) => {
  await page.goto('/');
  await stored(page);
  await context.setOffline(true);
  await learn(page, 'french-defense', /Winawer/);
  await expect(page.getByText('Hit the base')).toBeVisible();
  await page.goto('/study/openings');
  await expect(page.getByText(/^149 openings/)).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`openings are accessible, and fit a phone, in ${colorScheme}`, async ({
    page,
  }, info) => {
    await page.clock.install({ time: NOW });
    await page.goto('/settings');
    await page
      .getByText(colorScheme === 'dark' ? 'Dark' : 'Light', { exact: true })
      .click();
    await page.setViewportSize({ width: 375, height: 812 });
    const check = async (name: string) => {
      const { violations } = await new AxeBuilder({ page })
        .include('main')
        .analyze();
      expect(violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      if (process.env.SHOTS) {
        await page.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
        });
      }
    };
    await page.goto('/study/openings');
    await expect(page.getByText('Italian Game').first()).toBeVisible();
    await check('openings');
    await page.goto('/study/openings/sicilian-defense');
    await page.getByRole('checkbox').first().check();
    await check('opening');
    await learn(page, 'sicilian-defense', /Najdorf/);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await check('line');
    await page.setViewportSize({ width: 1440, height: 900 });
    await check('line-wide');
    await page.getByRole('link', { name: 'Play it from memory' }).click();
    await page.clock.runFor(600);
    await check('play-wide');
    await page.goto('/study/openings/sicilian-defense');
    await expect(page.getByText('Learning')).toBeVisible();
    await check('opening-wide');
    await page.clock.setSystemTime(NOW + DAY);
    await page.goto('/study');
    await expect(page.getByText(/opening moves, about/)).toBeVisible();
    await check('study-wide');
    await page.getByRole('link', { name: 'Start studying' }).click();
    await playMove(page, 'c5');
    await expect(page.getByText('Your opening')).toBeVisible();
    await check('card-wide');
  });
}
