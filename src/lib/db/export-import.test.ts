import 'fake-indexeddb/auto';

import type { Puzzle } from '@/lib/puzzles';

import { exportData, exportFileName } from './export';
import {
  ImportError,
  importData,
  parseExportFile,
  summarizeExport,
  validateExportFile,
} from './import';
import { removeCard } from './cards';
import { addLines } from './lines';
import { SCHEMA_VERSION } from './migrations';
import { PassantDB } from './schema';
import type { FsrsState } from './types';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const fsrs: FsrsState = {
  due: 0,
  stability: 0,
  difficulty: 0,
  reps: 0,
  lapses: 0,
  state: 0,
};

const puzzle: Puzzle = {
  id: '00sHx',
  fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'],
  rating: 1760,
  topics: ['mateIn2'],
};

let n = 0;
function freshDb() {
  return new PassantDB(`passant-test-${n++}`);
}

async function seed(db: PassantDB) {
  const bookId = await db.books.add({
    title: 'My System',
    format: 'paste',
    coverColor: 2,
    fileBlob: new Blob(['epub']),
    progress: { pct: 10 },
    createdAt: 1,
    updatedAt: 1,
  });
  const chapterId = await db.chapters.add({
    bookId,
    order: 0,
    title: 'Chapter 1',
    parseState: 'ready',
    issues: 0,
  });
  const exampleId = await db.examples.add({
    bookId,
    chapterId,
    order: 0,
    page: 87,
    start: { fen: START, source: 'initial' },
    tree: { startFen: START, root: [] },
  });
  await db.books.update(bookId, { progress: { pct: 10, exampleId } });
  const gameId = await db.games.add({
    source: 'lichess',
    sourceId: 'abc123',
    pgn: '1. e4 *',
    headers: {},
    positionKeys: [START],
  });
  const noteId = await db.notes.add({
    positionKey: START,
    fen: `${START} 0 1`,
    body: 'Open with the king pawn.',
    tags: ['openings'],
    shapes: [],
    bookId,
    exampleId,
    gameId,
    createdAt: 1,
    updatedAt: 1,
  });
  const cardId = await db.cards.add({
    kind: 'find-move',
    refId: noteId,
    positionKey: START,
    fen: `${START} 0 1`,
    answer: 'e4',
    fsrs,
    due: 5,
  });
  await db.reviews.add({ cardId, grade: 3, reviewedAt: 4 });
  await db.cards.add({
    kind: 'puzzle',
    refId: 0,
    puzzle,
    positionKey: START,
    fen: puzzle.fen,
    fsrs,
    due: 6,
  });
  await db.puzzleAttempts.add({
    puzzleId: puzzle.id,
    rating: puzzle.rating,
    topics: puzzle.topics,
    solved: false,
    at: 7,
  });
  await db.settings.put({ key: 'engine.depth', value: 18 });
}

describe('export', () => {
  it('writes every user table and drops EPUB blobs', async () => {
    const db = freshDb();
    await seed(db);
    const file = await exportData(db, 1000);

    expect(file.app).toBe('passant');
    expect(file.schemaVersion).toBe(SCHEMA_VERSION);
    expect(summarizeExport(file)).toEqual({
      books: 1,
      chapters: 1,
      examples: 1,
      games: 1,
      notes: 1,
      lines: 0,
      cards: 2,
      reviews: 1,
      puzzleAttempts: 1,
      settings: 1,
    });
    expect(file.tables.books[0]).not.toHaveProperty('fileBlob');
    // survives a JSON round trip
    expect(parseExportFile(JSON.stringify(file))).toEqual(file);
  });

  it('names the file by date', () => {
    expect(exportFileName(Date.UTC(2026, 11, 12))).toBe(
      'passant-export-2026-12-12.zip',
    );
  });
});

describe('import', () => {
  it('reads a file from before puzzles', async () => {
    const source = freshDb();
    await seed(source);
    const {
      puzzleAttempts: _new,
      lines: _lines,
      ...tables
    } = (await exportData(source)).tables;
    const old = { app: 'passant', schemaVersion: 1, exportedAt: 1, tables };
    const target = freshDb();
    const added = await importData(
      target,
      parseExportFile(JSON.stringify(old)),
    );
    expect(added).toMatchObject({ notes: 1, puzzleAttempts: 0 });
  });

  it('restores an export into an empty database exactly', async () => {
    const source = freshDb();
    await seed(source);
    const file = await exportData(source);

    const target = freshDb();
    await importData(target, file);
    const again = await exportData(target);

    expect(again.tables).toEqual(file.tables);
  });

  it('merges without overwriting and rewrites references', async () => {
    const db = freshDb();
    await seed(db);
    const file = await exportData(db);

    const added = await importData(db, file);

    // the game already exists (same source + id), so it is reused
    expect(added.games).toBe(0);
    expect(added.notes).toBe(1);
    expect(await db.books.count()).toBe(2);
    expect(await db.games.count()).toBe(1);

    const notes = await db.notes.toArray();
    const books = await db.books.toArray();
    const examples = await db.examples.toArray();
    const all = await db.cards.toArray();
    const cards = all.filter((c) => c.kind !== 'puzzle');
    const reviews = await db.reviews.toArray();

    expect(notes[1].bookId).toBe(books[1].id);
    expect(notes[1].exampleId).toBe(examples[1].id);
    expect(notes[1].gameId).toBe(notes[0].gameId);
    expect(books[1].progress.exampleId).toBe(examples[1].id);
    expect(examples[1].chapterId).not.toBe(examples[0].chapterId);
    expect(cards[1].refId).toBe(notes[1].id);
    expect(reviews[1].cardId).toBe(cards[1].id);
    expect(all.filter((c) => c.puzzle?.id === puzzle.id)).toHaveLength(2);
  });

  it('keeps the original EPUB blob untouched when merging', async () => {
    const db = freshDb();
    await seed(db);
    await importData(db, await exportData(db));
    const [original, imported] = await db.books.toArray();
    // jsdom's structured clone can't keep a real Blob, so check presence only
    expect(original).toHaveProperty('fileBlob');
    expect(imported).not.toHaveProperty('fileBlob');
  });
});

describe('lines', () => {
  it('come through once, and a shared card keeps its own history', async () => {
    const here = freshDb();
    const there = freshDb();
    const side = 'white' as const;
    const italian = { name: 'Italian', side, moves: ['e4', 'e5', 'Nf3'] };
    await addLines([italian], there, 1);
    await addLines(
      [{ name: 'Vienna', side, moves: ['e4', 'e5', 'Nc3'] }, italian],
      here,
      1,
    );
    const [first] = await here.cards.toArray();
    await here.cards.update(first.id, { due: 123 });
    const added = await importData(here, await exportData(there));
    expect(added).toMatchObject({ lines: 0, cards: 0 });
    expect(await here.cards.get(first.id)).toMatchObject({ due: 123 });

    await importData(there, await exportData(here));
    expect(await there.lines.count()).toBe(2);
    const cards = await there.cards.toArray();
    expect(cards.map((c) => [c.answer, c.alsoGood])).toEqual([
      ['e4', undefined],
      ['Nf3', ['Nc3']],
    ]);
  });

  it("don't bring back a card that was stopped here", async () => {
    const here = freshDb();
    const there = freshDb();
    const side = 'white' as const;
    await addLines([{ name: 'Open', side, moves: ['e4', 'e5'] }], here, 1);
    await removeCard((await here.cards.toArray())[0].id, here);
    await addLines(
      [{ name: 'Sicilian', side, moves: ['e4', 'c5', 'Nf3'] }],
      there,
      1,
    );
    const added = await importData(here, await exportData(there));
    expect(added).toMatchObject({ lines: 1, cards: 1 });
    const cards = await here.cards.toArray();
    expect(cards.map(({ answer }) => answer)).toEqual(['Nf3']);
  });

  it('leaves nothing of a card whose line is gone', async () => {
    const here = freshDb();
    const there = freshDb();
    const moves = ['e4'];
    await addLines([{ name: 'Open', side: 'white', moves }], there, 1);
    const [card] = await there.cards.toArray();
    await there.reviews.add({ cardId: card.id, grade: 3, reviewedAt: 1 });
    await there.lines.clear();
    await importData(here, await exportData(there));
    expect(await here.cards.count()).toBe(0);
    expect(await here.reviews.count()).toBe(0);
  });
});

describe('validation', () => {
  it('rejects text that is not JSON', () => {
    expect(() => parseExportFile('not json')).toThrow(ImportError);
  });

  it('rejects files from another app', () => {
    expect(() => validateExportFile({ app: 'other' })).toThrow(
      'not a Passant export',
    );
  });

  it('rejects exports from a newer schema', () => {
    expect(() =>
      validateExportFile({
        app: 'passant',
        schemaVersion: SCHEMA_VERSION + 1,
        tables: {},
      }),
    ).toThrow('newer version');
  });

  it('rejects exports with a missing table', () => {
    expect(() =>
      validateExportFile({
        app: 'passant',
        schemaVersion: 1,
        tables: { books: [] },
      }),
    ).toThrow('missing its chapters');
  });

  it('keeps a review, and mistakes whose game was removed', async () => {
    const from = freshDb();
    const review = { depth: 16, positions: [], book: 0, finishedAt: 5 };
    const gameId = await from.games.add({
      source: 'pgn',
      sourceId: 'reviewed',
      pgn: '1. e4 *',
      headers: {},
      positionKeys: [START],
      review,
    });
    const card = {
      kind: 'blunder' as const,
      positionKey: START,
      fen: `${START} 0 1`,
      answer: 'e4',
      alsoGood: ['d4'],
      fsrs,
      due: 5,
    };
    await from.cards.bulkAdd([
      { ...card, refId: gameId },
      { ...card, refId: 999 },
    ]);
    const to = freshDb();
    // So that ids don't happen to match.
    await to.games.add({
      source: 'pgn',
      sourceId: 'other',
      pgn: '1. d4 *',
      headers: {},
      positionKeys: [],
    });
    await importData(to, await exportData(from));
    const game = await to.games.where({ source: 'pgn' }).last();
    expect(game).toMatchObject({ sourceId: 'reviewed', review });
    expect(await to.cards.toArray()).toMatchObject([
      { refId: game!.id, alsoGood: ['d4'] },
      { refId: 0, answer: 'e4' },
    ]);
  });
});
