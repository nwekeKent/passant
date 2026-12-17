import {
  EXPORT_APP_ID,
  EXPORT_TABLES,
  type ExportFile,
  type ExportTable,
} from './export';
import {
  lineIdentity,
  isStopped,
  openingCard,
  refreshOpeningCard,
} from './lines';
import { SCHEMA_VERSION } from './migrations';
import type { PassantDB } from './schema';

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportError';
  }
}

export type ImportSummary = Record<ExportTable, number>;

/** Checks the shape of a parsed export file. Throws ImportError if it's wrong. */
export function validateExportFile(data: unknown): ExportFile {
  if (typeof data !== 'object' || data === null) {
    throw new ImportError('This file is not a Passant export.');
  }
  const file = data as Partial<ExportFile>;
  if (file.app !== EXPORT_APP_ID) {
    throw new ImportError('This file is not a Passant export.');
  }
  if (typeof file.schemaVersion !== 'number' || file.schemaVersion < 1) {
    throw new ImportError('This export has no valid version.');
  }
  if (file.schemaVersion > SCHEMA_VERSION) {
    throw new ImportError(
      'This export comes from a newer version of Passant. Update the app, then import again.',
    );
  }
  const tables = file.tables as Record<string, unknown> | undefined;
  if (typeof tables !== 'object' || tables === null) {
    throw new ImportError('This export has no data.');
  }
  // Tables added since the file was written are empty in it.
  if (file.schemaVersion < 2) tables.puzzleAttempts ??= [];
  if (file.schemaVersion < 4) tables.lines ??= [];
  for (const name of EXPORT_TABLES) {
    if (!Array.isArray(tables[name])) {
      throw new ImportError(`This export is missing its ${name}.`);
    }
  }
  return file as ExportFile;
}

/** Parses and validates the text of an export file. */
export function parseExportFile(text: string): ExportFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError('This file is not valid JSON.');
  }
  return validateExportFile(data);
}

/** What an import would add, for the confirmation step. */
export function summarizeExport(file: ExportFile): ImportSummary {
  return Object.fromEntries(
    EXPORT_TABLES.map((name) => [name, file.tables[name].length]),
  ) as ImportSummary;
}

function remap(map: Map<number, number>, id: number | undefined) {
  if (id === undefined) return undefined;
  return map.get(id);
}

/**
 * Merges an export into the database. Imported records get fresh ids and
 * every reference between them is rewritten, so nothing already stored is
 * overwritten. Games already present (same source and source id) are reused.
 * Settings are overwritten by key. Runs in one transaction: all or nothing.
 */
export async function importData(
  db: PassantDB,
  file: ExportFile,
  /** Book files by the id their book has in the export. */
  bookFiles: ReadonlyMap<number, Blob> = new Map(),
): Promise<ImportSummary> {
  const { tables } = validateExportFile(file);
  const added: ImportSummary = Object.fromEntries(
    EXPORT_TABLES.map((name) => [name, 0]),
  ) as ImportSummary;

  await db.transaction('rw', EXPORT_TABLES, async () => {
    const bookIds = new Map<number, number>();
    const chapterIds = new Map<number, number>();
    const exampleIds = new Map<number, number>();
    const gameIds = new Map<number, number>();
    const noteIds = new Map<number, number>();
    const cardIds = new Map<number, number>();

    for (const { id, ...book } of tables.books) {
      const fileBlob = bookFiles.get(id);
      bookIds.set(
        id,
        await db.books.add({ ...book, ...(fileBlob && { fileBlob }) }),
      );
      added.books++;
    }

    for (const { id, ...chapter } of tables.chapters) {
      const bookId = remap(bookIds, chapter.bookId);
      if (bookId === undefined) continue;
      chapterIds.set(id, await db.chapters.add({ ...chapter, bookId }));
      added.chapters++;
    }

    for (const { id, ...example } of tables.examples) {
      const bookId = remap(bookIds, example.bookId);
      const chapterId = remap(chapterIds, example.chapterId);
      if (bookId === undefined || chapterId === undefined) continue;
      exampleIds.set(
        id,
        await db.examples.add({ ...example, bookId, chapterId }),
      );
      added.examples++;
    }

    for (const book of tables.books) {
      const exampleId = remap(exampleIds, book.progress.exampleId);
      if (book.progress.exampleId !== undefined) {
        await db.books.update(bookIds.get(book.id)!, {
          progress: { ...book.progress, exampleId },
        });
      }
    }

    for (const { id, ...game } of tables.games) {
      const existing = await db.games
        .where('[source+sourceId]')
        .equals([game.source, game.sourceId])
        .first();
      if (existing) {
        gameIds.set(id, existing.id);
        continue;
      }
      gameIds.set(id, await db.games.add(game));
      added.games++;
    }

    for (const { id, ...note } of tables.notes) {
      noteIds.set(
        id,
        await db.notes.add({
          ...note,
          bookId: remap(bookIds, note.bookId),
          exampleId: remap(exampleIds, note.exampleId),
          gameId: remap(gameIds, note.gameId),
        }),
      );
      added.notes++;
    }

    // Before the new lines go in, which would look like it too.
    const stopped = new Set<string>();
    for (const { kind, positionKey } of tables.cards) {
      if (kind === 'opening' && (await isStopped(positionKey, db))) {
        stopped.add(positionKey);
      }
    }
    const known = new Set((await db.lines.toArray()).map(lineIdentity));
    for (const { id: _id, ...line } of tables.lines) {
      if (known.has(lineIdentity(line))) continue;
      known.add(lineIdentity(line));
      await db.lines.add(line);
      added.lines++;
    }

    for (const { id, ...card } of tables.cards) {
      // One per position. The one that's here keeps its own history, and one
      // that was stopped here stays away.
      if (
        card.kind === 'opening' &&
        (stopped.has(card.positionKey) ||
          (await openingCard(card.positionKey, db)))
      ) {
        continue;
      }
      const refId =
        card.kind === 'puzzle' || card.kind === 'opening'
          ? card.refId
          : card.kind === 'blunder'
            ? // Its game may have been removed. The card works without it.
              (remap(gameIds, card.refId) ?? 0)
            : remap(noteIds, card.refId);
      if (refId === undefined) continue;
      cardIds.set(id, await db.cards.add({ ...card, refId }));
      added.cards++;
    }

    for (const { id: _id, ...review } of tables.reviews) {
      const cardId = remap(cardIds, review.cardId);
      if (cardId === undefined) continue;
      await db.reviews.add({ ...review, cardId });
      added.reviews++;
    }

    // Lines from both sides may play different moves from one position. After
    // the reviews, so that those of a card without a line go with it.
    const openings = await db.cards.where({ kind: 'opening' }).toArray();
    for (const { positionKey } of openings) {
      await refreshOpeningCard(positionKey, db);
    }

    for (const { id: _id, ...attempt } of tables.puzzleAttempts) {
      await db.puzzleAttempts.add(attempt);
      added.puzzleAttempts++;
    }

    await db.settings.bulkPut(tables.settings);
    added.settings = tables.settings.length;
  });

  return added;
}
