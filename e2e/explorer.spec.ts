import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { lichessLine } from '../src/lib/games/fixtures';
import { expect, pasteGame, stored, test } from './app';

// Nothing leaves the machine: these answers are made up here.
test.use({ outside: ['lichess.org', 'explorer.lichess.org'] });

const results = { white: 400, draws: 400, black: 200 };
const ANSWERS: Record<string, object[]> = {
  w: [
    { uci: 'e2e4', averageRating: 2410, ...results },
    { uci: 'd2d4', averageRating: 2420, white: 1, draws: 0, black: 1 },
    // Not legal, so it's never offered.
    { uci: 'e2e5', averageRating: 2420, ...results },
  ],
  b: [{ uci: 'c7c5', averageRating: 2390, ...results }],
};

async function fakeMasters(page: Page) {
  const asked: string[] = [];
  await page.route('https://explorer.lichess.org/masters?**', (route) => {
    const fen = new URL(route.request().url()).searchParams.get('fen')!;
    asked.push(fen);
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        ...results,
        moves: ANSWERS[fen.split(' ')[1]],
        topGames: [
          {
            id: 'abcd1234',
            winner: 'white',
            white: { name: 'First' },
            black: { name: 'Second' },
            year: 2020,
          },
        ],
      },
    });
  });
  return asked;
}

async function importYourGames(page: Page) {
  await page.route('https://lichess.org/api/games/user/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/x-ndjson',
      body:
        lichessLine({
          id: 'game1',
          at: Date.UTC(2026, 0, 1),
          white: 'Kent',
          black: 'Rival',
          moves: 'e4 c5 Nf3 d6',
          result: '1-0',
        }) + '\n',
    }),
  );
  await page.goto('/analysis/import');
  await page.getByLabel('Lichess username').fill('kent');
  await page.getByRole('button', { name: 'Import games' }).click();
  await expect(page.getByText("1 game of Kent's added.")).toBeVisible();
}

const explorer = (page: Page) =>
  page.getByRole('region', { name: 'Opening explorer' });

test('explore what masters played', async ({ page }) => {
  await fakeMasters(page);
  await page.goto('/analysis/explorer');
  await expect(explorer(page).getByText('1 move couldn')).toBeVisible();
  const e4 = explorer(page).getByRole('button', { name: /^1\.e4/ });
  await expect(e4).toHaveAccessibleName(
    /1,000 games: White won 40%, drew 40%, Black won 20%.*2410/,
  );
  await e4.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText("King's Pawn Game")).toBeVisible();
  await explorer(page).getByRole('button', { name: /^1…c5/ }).click();
  await expect(page.getByText('Sicilian Defense')).toBeVisible();
  await expect(explorer(page).getByRole('link')).toHaveAttribute(
    'href',
    'https://lichess.org/import/master/abcd1234/white',
  );

  // The line is in the address.
  await page.reload();
  await expect(page.getByRole('img', { name: /After 1…c5/ })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('img', { name: /After 1\.e4/ })).toBeVisible();
});

test.describe('when Lichess turns it down', () => {
  test.use({ refusals: true });
  for (const [status, message] of [
    [401, 'Lichess now asks for a login to show master games'],
    [429, 'Lichess asked for a pause'],
    [500, "Lichess didn't answer"],
  ] as const) {
    test(`says so when Lichess answers ${status}`, async ({ page }) => {
      await page.route('https://explorer.lichess.org/masters?**', (route) =>
        route.fulfill({
          status,
          headers: { 'access-control-allow-origin': '*' },
        }),
      );
      await page.goto('/analysis/explorer');
      await expect(explorer(page).getByRole('status')).toContainText(message);
    });
  }
});

test('a game asks nothing until the explorer is shown', async ({ page }) => {
  const asked = await fakeMasters(page);
  await pasteGame(page);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(600);
  expect(asked).toEqual([]);
  await page.getByRole('button', { name: 'Show explorer' }).click();
  await explorer(page).getByRole('button', { name: /^1…c5/ }).click();
  // Played as a variation, as on the board.
  await expect(page.getByRole('img', { name: /After 1…c5/ })).toBeVisible();

  // Without games of yours there's a way to get some.
  await page.getByRole('button', { name: 'Your games' }).click();
  await expect(
    page.getByRole('link', { name: 'Import your games' }),
  ).toBeVisible();
});

test('your games, offline too', async ({ page, context }) => {
  await fakeMasters(page);
  await importYourGames(page);
  await stored(page);
  await page.goto('/analysis/explorer');
  await explorer(page)
    .getByRole('button', { name: /^1\.e4/ })
    .waitFor();
  await context.setOffline(true);
  await page.reload();
  // Seen before, so it's still here. The next position isn't.
  await explorer(page)
    .getByRole('button', { name: /^1\.e4/ })
    .click();
  await expect(page.getByText('need a connection')).toBeVisible();

  await page.getByRole('button', { name: 'Your games' }).click();
  await expect(
    explorer(page).getByRole('button', { name: /^1…c5 ?1 game: You won 100%/ }),
  ).toBeVisible();
  await page.getByLabel('You had').selectOption('Black');
  await expect(page.getByText('None of your games got here.')).toBeVisible();

  // Back online, it asks by itself.
  await page.getByRole('button', { name: 'Masters' }).click();
  await expect(page.getByText('need a connection')).toBeVisible();
  await context.setOffline(false);
  await expect(
    explorer(page).getByRole('button', { name: /^1…c5/ }),
  ).toBeVisible();
});

test('the explorer is accessible and fits a phone', async ({ page }) => {
  await fakeMasters(page);
  for (const theme of ['Light', 'Dark']) {
    await page.goto('/settings');
    await page.getByText(theme, { exact: true }).click();
    await page.goto('/analysis/explorer?line=e4&ply=1');
    await explorer(page).getByRole('button', { name: /^1…c5/ }).waitFor();
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => ({ theme, id }))).toEqual([]);
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 375, height: 812 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBe(0);
    await page.setViewportSize(size);
  }
});
