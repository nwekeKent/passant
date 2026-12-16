import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

import { book, expect, openSample, pasteGame, test } from './app';

const TABLES = [
  'books',
  'chapters',
  'examples',
  'games',
  'notes',
  'cards',
  'reviews',
  'puzzleAttempts',
];

/** Everything stored, with files as their size. */
const stored = (page: Page) =>
  page.evaluate(
    (tables) =>
      new Promise<Record<string, unknown[]>>((resolve, reject) => {
        const open = indexedDB.open('passant');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all: Record<string, unknown[]> = {};
          const read = open.result.transaction(tables);
          for (const table of tables) {
            const rows = read.objectStore(table).getAll();
            rows.onsuccess = () => {
              all[table] = rows.result.map((row: { fileBlob?: Blob }) =>
                row.fileBlob ? { ...row, fileBlob: row.fileBlob.size } : row,
              );
            };
          }
          read.oncomplete = () => {
            open.result.close();
            resolve(all);
          };
        };
      }),
    TABLES,
  );

/** Records get new ids on import, so number them from their first. */
function renumber(all: Record<string, unknown[]>) {
  const maps = new Map<string, Map<number, number>>();
  for (const [table, rows] of Object.entries(all)) {
    maps.set(
      table,
      new Map(rows.map((row, i) => [(row as { id: number }).id, i + 1])),
    );
  }
  const REFS: Record<string, string> = {
    bookId: 'books',
    chapterId: 'chapters',
    exampleId: 'examples',
    gameId: 'games',
    cardId: 'cards',
    refId: 'notes',
  };
  return JSON.parse(
    JSON.stringify(
      Object.fromEntries(
        Object.entries(all).map(([table, rows]) => [
          table,
          rows.map((row) => ({
            ...(row as object),
            id: maps.get(table)!.get((row as { id: number }).id),
          })),
        ]),
      ),
      (key, value: unknown) =>
        REFS[key] && typeof value === 'number'
          ? (maps.get(REFS[key])!.get(value) ?? value)
          : value,
    ),
  ) as unknown;
}

test('export, delete everything and import bring it all back', async ({
  page,
}) => {
  await openSample(page);
  await book(page).getByRole('button', { name: '3.Bc4' }).first().click();
  await page.getByRole('button', { name: 'Save position' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Title').fill('The pin');
  await sheet.getByLabel('Make a practice card').check();
  await sheet.getByRole('button', { name: 'Save position' }).click();
  await expect(sheet).toBeHidden();
  await pasteGame(page);

  await page.goto('/settings');
  const before = await stored(page);
  expect(before.notes).toHaveLength(1);
  expect(before.cards).toHaveLength(1);
  expect(before.games).toHaveLength(1);

  await page.getByLabel('Include the EPUB and PDF files').check();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export data' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^passant-export-.*\.zip$/);
  const buffer = readFileSync(await file.path());

  // Asked twice, and backing out keeps everything.
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('Export your data first')).toBeVisible();
  await page.getByRole('button', { name: 'Keep my data' }).click();
  expect(await stored(page)).toEqual(before);
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await expect(page.getByText('Everything was deleted.')).toBeVisible();
  expect(Object.values(await stored(page)).flat()).toEqual([]);

  await page.locator('input[type=file]').setInputFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/zip',
    buffer,
  });
  await expect(page.getByText(/This file adds 1 book,/)).toBeVisible();
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByText(/^Imported/)).toBeVisible();
  expect(renumber(await stored(page))).toEqual(renumber(before));

  // The book opens without adding its file again.
  await page.goto('/books');
  await page
    .getByRole('link', { name: /Three short attacks/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Three short attacks',
  );
});

test('a file from elsewhere is refused', async ({ page }) => {
  await page.goto('/settings');
  await page.locator('input[type=file]').setInputFiles({
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"other"}'),
  });
  await expect(page.getByRole('alert')).toContainText('not a Passant export');
});
