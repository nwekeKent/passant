import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { lichessLine } from '../src/lib/games/fixtures';
import { expect, stored, test, tomorrow } from './app';

// Short, with a mistake that's clear at any depth: 4.Qxf7 is mate after it.
const PGN =
  '[White "Scholar"]\n[Black "Pupil"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0';

async function open(page: Page) {
  // Only this device: the cloud would be another site.
  await page.addInitScript(() => {
    localStorage.setItem(
      'passant-settings',
      JSON.stringify({
        state: { cloudEval: false, engineDepth: 14 },
        version: 1,
      }),
    );
  });
  await page.goto('/analysis/new');
  await page.getByLabel('PGN or moves').fill(PGN);
  await page.getByRole('button', { name: 'Open on the board' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Scholar',
  );
}

const reviewed = (page: Page) =>
  page.getByRole('slider', { name: 'Move in the game' });

test('review a game, retry the mistake and practise it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Review game' }).click();
  await expect(reviewed(page)).toBeVisible({ timeout: 30_000 });

  // Marked in the list, and explained when you're there.
  const blunder = page.getByRole('button', { name: /Nf6\?\? \(blunder\)/ });
  await blunder.click();
  await expect(page.getByText(/Nf6\s*Blunder/)).toBeVisible();
  // And on the board, by the piece that moved.
  const badge = page.locator('main [data-badge]').first();
  await expect(badge).toHaveAttribute('data-badge', 'blunder');
  await expect(
    page.getByRole('img', { name: /After 3…Nf6, blunder/ }),
  ).toBeVisible();
  await expect(page.getByText("Engine's choice:")).toBeVisible();
  const answer = (
    await page.getByText("Engine's choice:").locator('span').innerText()
  ).trim();
  await reviewed(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText(/Qxf7#\s*Best move/)).toBeVisible();

  // Colours fade from one theme to the other; don't measure them halfway.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['light', 'dark']) {
    await page.evaluate(
      (dark) => document.documentElement.classList.toggle('dark', dark),
      theme === 'dark',
    );
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  }

  // On a phone only the page's content scrolls, with nothing blank below it.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 375, height: 600 });
  const { over, wide } = await page.getByRole('main').evaluate((main) => ({
    over: document.documentElement.scrollHeight - innerHeight,
    wide: main.scrollWidth - main.clientWidth,
  }));
  expect({ over, wide }).toEqual({ over: 0, wide: 0 });
  await page.setViewportSize(size);

  await page
    .getByRole('button', { name: "Retry Pupil's mistakes (1)" })
    .click();
  await expect(page.getByText('was played here, the red arrow.')).toBeVisible();
  // The move before and the one that went wrong are on the board.
  await expect(
    page.getByRole('img', { name: /Position to solve, after 3\.Qh5/ }),
  ).toBeVisible();
  await expect(page.locator('.passant-board square.last-move')).toHaveCount(2);
  const arrow = page.locator('.passant-board .cg-shapes line');
  await expect(arrow).toHaveCount(1);
  // The answer is nowhere until it's found.
  const main = page.getByRole('main');
  expect((await main.innerHTML()).includes(answer)).toBe(false);
  await page.getByLabel('Type a move').fill('h6');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(arrow).toHaveCount(0);
  const wrong = page.getByText("isn't the move");
  await expect(wrong).toBeVisible();
  // It's taken back first.
  await expect(wrong).toBeHidden();
  await page.getByLabel('Type a move').fill(answer);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText("The engine's choice:")).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();

  await expect(
    page.getByRole('heading', { name: 'You found 0 of 1' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Add 1 to Study' }).click();
  await expect(page.getByText('1 added to Study.')).toBeVisible();
  await expect(reviewed(page)).toBeVisible();

  await page.getByRole('link', { name: 'Analysis' }).first().click();
  await expect(page.getByText('✓ Reviewed')).toBeVisible();

  await tomorrow(page);
  await page.goto('/study/session');
  await expect(page.getByText('A mistake from a game')).toBeVisible();
  await page.getByLabel('Type a move').fill(answer);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('✓ You found it.')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Scholar – Pupil' }),
  ).toBeVisible();

  // Enough of this one. Then not, then enough after all.
  await page.getByRole('button', { name: 'Stop practising this' }).click();
  await expect(page.getByText('Done for today')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('A mistake from a game')).toBeVisible();
  await page.getByRole('button', { name: 'Show the answer' }).click();
  await page.getByRole('button', { name: 'Stop practising this' }).click();
  await expect(page.getByText('Done for today')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Nothing due today')).toBeVisible();
});

test('a review goes on after a stop and works offline', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await stored(page);
  await open(page);
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Review game' }).click();
  await expect(page.getByText(/Going through the game: [1-9]/)).toBeVisible({
    timeout: 20_000,
  });
  const stop = page.getByRole('button', { name: 'Stop' });
  await stop.click();
  await expect(page.getByText("The review isn't finished yet.")).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue the review' }).click();
  await expect(reviewed(page)).toBeVisible({ timeout: 30_000 });
});

test('arrows follow the engine and the setting', async ({ page }) => {
  await open(page);
  const arrows = page.locator('.passant-board .cg-custom-svgs text');
  await expect(arrows).toHaveCount(0);
  await page.getByRole('button', { name: 'Show engine' }).click();
  await expect(arrows).toHaveCount(3, { timeout: 20_000 });
  await page.getByLabel('Arrows').selectOption('5');
  await expect(arrows).toHaveCount(5, { timeout: 20_000 });
  await page.getByLabel('Arrows').selectOption('0');
  await expect(arrows).toHaveCount(0);
  await page.getByRole('button', { name: 'Hide engine' }).click();
  // Not a fresh load: that would set the settings again.
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByLabel('Arrows')).toHaveValue('0');
});

test('the whole board shows without scrolling', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Show engine' }).click();
  for (const [width, height, least] of [
    [1280, 720, 560],
    [1440, 900, 740],
    [1920, 1080, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(async () => {
        const box = await page.locator('.passant-board').boundingBox();
        return !!box && box.width >= least && box.y + box.height <= height;
      })
      .toBe(true);
    await expect(
      page.getByRole('button', { name: 'Next move' }),
    ).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const spare = await page
    .getByRole('main')
    .evaluate((main) => main.scrollWidth - main.clientWidth);
  expect(spare).toBe(0);
});

test('a long game leaves nothing blank below it', async ({ page }) => {
  const shuffle = Array.from({ length: 60 }, (_, i) =>
    i % 2 ? 'Ng1 Ng8' : 'Nf3 Nf6',
  );
  await page.goto('/analysis/new');
  await page.getByLabel('PGN or moves').fill(`1. e4 e5 ${shuffle.join(' ')} *`);
  await page.getByRole('button', { name: 'Open on the board' }).click();
  await page.locator('.passant-board').waitFor();
  for (const [width, height] of [
    [1440, 780],
    [1000, 580],
    [900, 700],
    [390, 700],
  ]) {
    await page.setViewportSize({ width, height });
    const blank = () =>
      page.getByRole('main').evaluate((main) => {
        const content = [...main.children].reduce(
          (sum, child) => sum + child.getBoundingClientRect().height,
          0,
        );
        const below = main.scrollHeight - Math.max(content, main.clientHeight);
        const page = document.documentElement.scrollHeight - innerHeight;
        return Math.round(Math.max(below, page));
      });
    await expect.poll(blank, { message: `${width}` }).toBeLessThanOrEqual(1);
  }
});

test.describe('a game analysed on Lichess', () => {
  // Nothing leaves the machine: these answers are made up here.
  test.use({ outside: ['lichess.org'] });

  test("uses Lichess's analysis and no engine", async ({ page }) => {
    const game = {
      id: 'reviewed',
      at: Date.UTC(2026, 0, 1),
      moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#',
    };
    const analysis = [
      { eval: 20 },
      { eval: 20 },
      { eval: 10 },
      { eval: 10 },
      { eval: -20 },
      { mate: 1, best: 'g7g6', judgment: { name: 'Blunder' } },
      { mate: 1 },
    ];
    const headers = { 'access-control-allow-origin': '*' };
    await page.route('https://lichess.org/api/games/user/**', (route) =>
      route.fulfill({ headers, body: `${lichessLine(game)}\n` }),
    );
    // Analysed after it was imported.
    await page.route('https://lichess.org/game/export/**', (route) =>
      route.fulfill({ headers, body: lichessLine({ ...game, analysis }) }),
    );
    const engine: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/engine/')) engine.push(request.url());
    });

    await page.goto('/analysis/import');
    await page.getByLabel('Lichess username').fill('kent');
    await page.getByRole('button', { name: 'Import games' }).click();
    await page.getByRole('link', { name: 'See games of Kent' }).click();
    await page
      .getByRole('link', { name: /Kent – Rival/ })
      .first()
      .click();
    await page.getByRole('button', { name: 'Review game' }).click();
    await expect(page.getByText("From Lichess's analysis.")).toBeVisible();
    await page.getByRole('button', { name: /Nf6\?\? \(blunder\)/ }).click();
    await expect(page.getByText("Engine's choice:")).toContainText('g6');
    expect(engine).toEqual([]);
  });
});
