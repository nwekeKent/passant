import 'fake-indexeddb/auto';

import { endOfMainLine, fenAt, mainLine } from '@/lib/chess/move-tree';
import { parsePgn } from '@/lib/chess/pgn';
import { START_FEN } from '@/lib/chess/position';
import { positionKey } from '@/lib/chess/position-key';
import { parseText } from '@/lib/parser/parse';

import { createPasteBook, deleteBook, savePastedMoves } from './books';
import { exportData } from './export';
import { savePgnGames } from './games';
import { importData, parseExportFile } from './import';
import {
  cleanTags,
  deleteNote,
  findSources,
  renameTag,
  saveNote,
  updateNote,
} from './notes';
import { PassantDB } from './schema';
import type { Card, Review } from './types';

let n = 0;
const freshDb = () => new PassantDB(`notes-test-${n++}`);
const content = { title: 'Pin', body: 'Break it', tags: ['pins'], shapes: [] };

async function bookWithExample(db: PassantDB) {
  const bookId = await createPasteBook('My System', db);
  const { exampleId } = await savePastedMoves(
    {
      bookId,
      tree: parseText('1.e4 e5 2.Nf3 Nc6').tree,
      source: 'initial',
      page: 87,
    },
    db,
  );
  const example = (await db.examples.get(exampleId))!;
  return { bookId, exampleId, tree: example.tree };
}

describe('cleanTags', () => {
  it('trims, drops repeats and keeps existing spelling', () => {
    expect(
      cleanTags([' Pins ', 'pins', '', 'rook  endings'], ['PINS']),
    ).toEqual(['PINS', 'rook endings']);
  });
});

describe('notes', () => {
  it('come back for the same position reached another way', async () => {
    const db = freshDb();
    const a = parseText('1.Nf3 d5 2.d4').tree;
    const b = parseText('1.d4 d5 2.Nf3').tree;
    await saveNote(fenAt(a, endOfMainLine(a)), content, {}, db);
    const key = positionKey(fenAt(b, endOfMainLine(b)));
    expect(await db.notes.where({ positionKey: key }).toArray()).toMatchObject([
      { title: 'Pin' },
    ]);
  });

  it('can be changed, and keep their position', async () => {
    const db = freshDb();
    const id = await saveNote(START_FEN, content, { page: 3 }, db, 1);
    await updateNote(
      id,
      {
        title: '  ',
        body: 'New',
        tags: [],
        shapes: [{ orig: 'e2', dest: 'e4', brush: 'green' }],
      },
      db,
      2,
    );
    const note = (await db.notes.get(id))!;
    expect(note).toMatchObject({
      fen: START_FEN,
      body: 'New',
      tags: [],
      shapes: [{ orig: 'e2', dest: 'e4', brush: 'green' }],
      page: 3,
      createdAt: 1,
      updatedAt: 2,
    });
    expect(note.title).toBeUndefined();
    await expect(updateNote(99, content, db)).rejects.toThrow('gone');
  });

  it('take their cards and reviews with them, but not a game’s', async () => {
    const db = freshDb();
    const id = await saveNote(START_FEN, content, {}, db);
    const card = { refId: id, due: 0 } as Card;
    const mine = await db.cards.add({ ...card, kind: 'recall-note' });
    await db.cards.add({ ...card, kind: 'blunder' });
    await db.reviews.add({ cardId: mine, grade: 3, reviewedAt: 0 } as Review);
    await deleteNote(id, db);
    expect(await db.notes.count()).toBe(0);
    expect(await db.reviews.count()).toBe(0);
    expect((await db.cards.toArray()).map((c) => c.kind)).toEqual(['blunder']);
  });

  it('survive export and import with arrows and tags', async () => {
    const db = freshDb();
    const shapes = [{ orig: 'e2', brush: 'red' }];
    await saveNote(START_FEN, { ...content, shapes }, {}, db);
    const before = await db.notes.toArray();
    const file = JSON.stringify(await exportData(db));
    const other = freshDb();
    await importData(other, parseExportFile(file));
    expect(await other.notes.toArray()).toEqual(before);
  });
});

describe('renameTag', () => {
  it('renames everywhere, and merges into an existing tag', async () => {
    const db = freshDb();
    const tags = (t: string[]) =>
      saveNote(START_FEN, { ...content, tags: t }, {}, db);
    const a = await tags(['pins', 'endings']);
    const b = await tags(['pin', 'pins']);
    expect(await renameTag('endings', 'Rook endings', db)).toBe('Rook endings');
    expect(await renameTag('pin', 'PINS', db)).toBe('pins');
    expect((await db.notes.get(a))!.tags).toEqual(['pins', 'Rook endings']);
    expect((await db.notes.get(b))!.tags).toEqual(['pins']);
    // Only the spelling changes.
    expect(await renameTag('pins', 'Pins', db)).toBe('Pins');
    await expect(renameTag('Pins', ' ', db)).rejects.toThrow('name');
  });
});

describe('findSources', () => {
  it('names the book, example and page', async () => {
    const db = freshDb();
    const { bookId, exampleId, tree } = await bookWithExample(db);
    const node = mainLine(tree)[2];
    const source = { bookId, exampleId, nodeId: node.id, page: 87 };
    await saveNote(node.fenAfter, content, source, db);
    const [note] = await findSources(await db.notes.toArray(), db);
    expect(note.source).toMatchObject({
      ...source,
      title: 'My System',
      detail: 'Example 1, page 87',
    });
  });

  it('finds the position again when its move has a new id', async () => {
    const db = freshDb();
    const { bookId, exampleId, tree } = await bookWithExample(db);
    const node = mainLine(tree)[1];
    await saveNote(
      node.fenAfter,
      content,
      { bookId, exampleId, nodeId: 'old' },
      db,
    );
    const [note] = await findSources(await db.notes.toArray(), db);
    expect(note.source).toMatchObject({ exampleId, nodeId: node.id });
  });

  it('falls back to the book, then to nothing', async () => {
    const db = freshDb();
    const { bookId, exampleId } = await bookWithExample(db);
    const elsewhere = parseText('1.d4').tree;
    await saveNote(
      fenAt(elsewhere, endOfMainLine(elsewhere)),
      content,
      { bookId, exampleId },
      db,
    );
    const find = async () =>
      (await findSources(await db.notes.toArray(), db))[0];
    const { source } = await find();
    expect(source).toMatchObject({ kind: 'book', bookId });
    expect(source).toMatchObject({ exampleId: undefined, detail: 'page 87' });
    await deleteBook(bookId, db);
    expect((await find()).source).toBeUndefined();
    expect((await find()).title).toBe('Pin');
  });

  it('names the game', async () => {
    const db = freshDb();
    const games = parsePgn('[White "Ada"]\n[Black "Bo"]\n\n1. e4 e5 *');
    const { ids } = await savePgnGames(games, db);
    await saveNote(START_FEN, content, { gameId: ids[0], ply: 0 }, db);
    const [note] = await findSources(await db.notes.toArray(), db);
    expect(note.source).toMatchObject({
      kind: 'game',
      gameId: ids[0],
      title: 'Ada – Bo',
      nodeId: undefined,
    });
  });
});
