import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { lichessLine } from '../src/lib/games/fixtures';
import { expect, stored, test } from './app';

// Nothing leaves the machine: these answers are made up here.
test.use({ outside: ['lichess.org'] });

const DAY = 86_400_000;
const START = Date.UTC(2026, 0, 1);
const LINES = [
  { moves: 'e4 c5 Nf3 d6', result: '1-0' },
  { moves: 'e4 c5 Nc3 Nc6', result: '0-1' },
  { moves: 'e4 e5 Nf3 Nc6', result: '1-0' },
  { moves: 'd4 Nf6 c4 e6', result: '1/2-1/2' },
] as const;

/** 60 games: Rival has Black in all of them, against Kent in every other. */
const games = Array.from({ length: 60 }, (_, i) => ({
  id: `game${i}`,
  at: START + i * DAY,
  white: i % 2 ? 'Kent' : 'Someone',
  black: 'Rival',
  ...LINES[i % LINES.length],
}));

async function fakeLichess(page: Page, extra: typeof games = []) {
  const asked: URL[] = [];
  await page.route('https://lichess.org/api/games/user/**', (route) => {
    const url = new URL(route.request().url());
    asked.push(url);
    const name = url.pathname.split('/').pop()!.toLowerCase();
    const headers = { 'access-control-allow-origin': '*' };
    const { searchParams: query } = url;
    const found = [...games, ...extra]
      .filter(({ white, black }) =>
        [white, black].some((player) => player.toLowerCase() === name),
      )
      .filter(({ at }) => at >= Number(query.get('since') ?? 0))
      .filter(({ at }) => at <= Number(query.get('until') ?? Infinity))
      .sort((a, b) => b.at - a.at)
      .slice(0, Number(query.get('max') ?? Infinity));
    if (found.length === 0 && !query.has('since')) {
      return route.fulfill({ status: 404, headers, body: '{}' });
    }
    if (query.get('sort') === 'dateAsc') found.reverse();
    return route.fulfill({
      headers,
      contentType: 'application/x-ndjson',
      body: found.map((game) => lichessLine(game)).join('\n') + '\n',
    });
  });
  return asked;
}

async function importPlayer(page: Page, name: string, opponent = false) {
  await page.goto('/analysis/import');
  await page.getByLabel('Lichess username').fill(name);
  if (opponent) await page.getByLabel("Someone I'm preparing for").check();
  await page.getByRole('button', { name: 'Import games' }).click();
}

test('import your games, then get new ones', async ({ page }) => {
  const extra: typeof games = [];
  const asked = await fakeLichess(page, extra);
  await importPlayer(page, 'kent');
  await expect(page.getByText("30 games of Kent's added.")).toBeVisible();
  expect(asked[0].searchParams.get('max')).toBe('200');

  extra.push({ ...games[1], id: 'newest', at: START + 90 * DAY });
  await page.getByRole('button', { name: 'Get new games of Kent' }).click();
  await expect(page.getByText("1 game of Kent's added.")).toBeVisible();

  await page.getByRole('link', { name: 'See games of Kent' }).click();
  await expect(page.getByText('Showing 31 of 31')).toBeVisible();
  await page
    .getByRole('link', { name: /Kent – Rival/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Kent – Rival',
  );
  // Lichess's evaluations came with the game. They stay out of sight.
  await page.keyboard.press('End');
  await expect(page.getByRole('img', { name: /2…Nc6/ })).toBeVisible();
  await expect(page.getByText('%eval')).toHaveCount(0);
});

test('an opponent: filters, paging, board side and removal', async ({
  page,
}) => {
  await fakeLichess(page);
  await importPlayer(page, 'https://lichess.org/@/Rival', true);
  await expect(page.getByText("60 games of Rival's added.")).toBeVisible();
  await page.getByRole('link', { name: 'See the games' }).click();
  await expect(page.getByText('Showing 50 of 60')).toBeVisible();
  // Only the chosen filter is marked, for screen readers too.
  const marked = page
    .getByRole('navigation', { name: 'Show games' })
    .locator('[aria-current]');
  await expect(marked).toHaveText(/^Rival/);
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.getByText('Showing 60 of 60')).toBeVisible();

  // Seen from Rival's side, who has Black.
  await page
    .getByRole('link', { name: /Someone – Rival/ })
    .first()
    .click();
  await expect(page.locator('.cg-wrap')).toHaveClass(/orientation-black/);

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Remove Rival' }).click();
  await page.getByRole('button', { name: 'Delete the games' }).click();
  await expect(page.getByText('Removed Rival.')).toBeVisible();
  await page.goto('/analysis');
  await expect(page.getByText('No games yet')).toBeVisible();
});

test('prepare for an opponent', async ({ page }) => {
  await fakeLichess(page);
  await importPlayer(page, 'Rival', true);
  await page.getByRole('link', { name: 'Prepare for Rival' }).click();
  // You have White, so it starts with what they've faced.
  await expect(page.getByText('What Rival has faced')).toBeVisible();
  await page.getByRole('button', { name: /^1\.e4 ?45 games/ }).click();
  await expect(page.getByText('What Rival plays')).toBeVisible();
  const sicilian = page.getByRole('button', { name: /^1…c5 ?30 games/ });
  await expect(sicilian).toHaveAccessibleName(
    /Rival won 50%, drew 0%, lost 50%/,
  );
  await sicilian.click();
  await expect(page.getByRole('button', { name: /^2\.Nf3/ })).toBeVisible();

  // The line is in the address, so it survives a reload, and Back works.
  await page.reload();
  await expect(page.getByRole('img', { name: /After 1…c5/ })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('img', { name: /After 1\.e4/ })).toBeVisible();
  await page.goForward();

  await page.getByRole('button', { name: 'Save position' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Title').fill('Against the Sicilian');
  await sheet.getByRole('button', { name: 'Save position' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText('Against the Sicilian')).toBeVisible();

  // Their games open where the position comes up, with the note there too.
  await page
    .getByRole('link', { name: /– Rival/ })
    .first()
    .click();
  await expect(page.getByRole('img', { name: /After 1…c5/ })).toBeVisible();
  await expect(page.getByText('Against the Sicilian')).toBeVisible();

  await page.goto('/analysis/prepare/Rival');
  await page.getByLabel('You have').selectOption('Black');
  await expect(page.getByText('None of their games got here.')).toBeVisible();
  await expect(page.locator('.cg-wrap')).toHaveClass(/orientation-black/);
});

test('importing and preparing are accessible and fit a phone', async ({
  page,
}) => {
  await fakeLichess(page);
  await importPlayer(page, 'Rival', true);
  await expect(page.getByText("60 games of Rival's added.")).toBeVisible();
  for (const theme of ['Light', 'Dark']) {
    await page.goto('/settings');
    await page.getByText(theme, { exact: true }).click();
    for (const path of [
      '/analysis?player=lichess:rival',
      '/analysis/import',
      '/analysis/prepare/Rival?line=e4&ply=1',
      '/settings',
    ]) {
      await page.goto(path);
      await page.getByText('Rival').first().waitFor();
      await page.waitForTimeout(400);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id, nodes }) => ({
          theme,
          path,
          id,
          where: nodes.map((node) => node.target.join(' ')).slice(0, 5),
        })),
      ).toEqual([]);
      const size = page.viewportSize()!;
      await page.setViewportSize({ width: 375, height: 812 });
      const tooWide = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect({ path, tooWide }).toEqual({ path, tooWide: 0 });
      await page.setViewportSize(size);
    }
  }
});

test('stopping an import', async ({ page }) => {
  await page.route('https://lichess.org/**', () => {});
  await importPlayer(page, 'Kent');
  await expect(page.getByText('Asking Lichess')).toBeVisible();
  // It goes on while other screens are open.
  await page.getByRole('link', { name: 'Notes' }).first().click();
  await page.goBack();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText('Stopped. 0 games added.')).toBeVisible();
});

test('preparing works offline once the games are here', async ({
  page,
  context,
}) => {
  await fakeLichess(page);
  await importPlayer(page, 'Rival', true);
  await expect(page.getByText("60 games of Rival's added.")).toBeVisible();
  await stored(page);
  await context.setOffline(true);
  await page.goto('/analysis/prepare/Rival?line=e4&ply=1');
  await expect(page.getByRole('button', { name: /^1…c5/ })).toBeVisible();
});

test('importing without a connection', async ({ page, context }) => {
  await page.goto('/analysis/import');
  await expect(
    page.getByRole('button', { name: 'Import games' }),
  ).toBeEnabled();
  await context.setOffline(true);
  await expect(page.getByText('Importing needs a connection.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Import games' }),
  ).toBeDisabled();
});

test('a name that finds nothing', async ({ page }) => {
  await page.goto('/analysis/import');
  await page.getByRole('button', { name: 'Import games' }).click();
  await expect(page.getByRole('alert')).toContainText('username');
  await page.route('https://lichess.org/**', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': '*' },
      body: '',
    }),
  );
  await page.getByLabel('Lichess username').fill('nobody');
  await page.getByRole('button', { name: 'Import games' }).click();
  await expect(
    page.getByText('nobody has no games at these speeds.'),
  ).toBeVisible();
});
