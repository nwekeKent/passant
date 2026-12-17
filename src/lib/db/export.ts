import { SCHEMA_VERSION } from './migrations';
import type { PassantDB } from './schema';
import type {
  Book,
  Card,
  Chapter,
  Example,
  Game,
  Line,
  Note,
  PuzzleAttempt,
  Review,
  SettingEntry,
} from './types';

export const EXPORT_APP_ID = 'passant';

/** A stored book without its file, which travels beside the JSON (X4). */
export type ExportedBook = Omit<Book, 'fileBlob'>;

export type ExportFile = {
  app: typeof EXPORT_APP_ID;
  schemaVersion: number;
  exportedAt: number;
  tables: {
    books: ExportedBook[];
    chapters: Chapter[];
    examples: Example[];
    games: Game[];
    notes: Note[];
    lines: Line[];
    cards: Card[];
    reviews: Review[];
    puzzleAttempts: PuzzleAttempt[];
    settings: SettingEntry[];
  };
};

export type ExportTable = keyof ExportFile['tables'];

export const EXPORT_TABLES: readonly ExportTable[] = [
  'books',
  'chapters',
  'examples',
  'games',
  'notes',
  'lines',
  'cards',
  'reviews',
  'puzzleAttempts',
  'settings',
];

/**
 * Everything the user owns, as one JSON-safe object. The cache table is left
 * out: it only holds remote responses that can be fetched again.
 */
export async function exportData(
  db: PassantDB,
  now: number = Date.now(),
): Promise<ExportFile> {
  return db.transaction('r', EXPORT_TABLES, async () => {
    const books = (await db.books.toArray()).map(
      ({ fileBlob: _blob, ...book }) => book,
    );
    return {
      app: EXPORT_APP_ID,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: now,
      tables: {
        books,
        chapters: await db.chapters.toArray(),
        examples: await db.examples.toArray(),
        games: await db.games.toArray(),
        notes: await db.notes.toArray(),
        lines: await db.lines.toArray(),
        cards: await db.cards.toArray(),
        reviews: await db.reviews.toArray(),
        puzzleAttempts: await db.puzzleAttempts.toArray(),
        settings: await db.settings.toArray(),
      },
    };
  });
}

export function exportFileName(now: number = Date.now()): string {
  const day = new Date(now).toISOString().slice(0, 10);
  return `passant-export-${day}.zip`;
}
