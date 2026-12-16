import 'fake-indexeddb/auto';

import {
  addMove,
  createTree,
  endOfMainLine,
  fenAt,
  mainLine,
  type MoveTree,
} from '@/lib/chess/move-tree';
import { START_FEN } from '@/lib/chess/position';
import { parseText } from '@/lib/parser/parse';

import {
  addFileBook,
  attachFile,
  createPasteBook,
  deleteBook,
  findBookByHash,
  savePastedMoves,
  saveProgress,
  saveReadExample,
} from './books';
import { exportData } from './export';
import { importData, parseExportFile } from './import';
import { PassantDB } from './schema';

let n = 0;
const freshDb = () => new PassantDB(`books-test-${n++}`);

describe('paste books', () => {
  it('creates a book with a chapter to paste into', async () => {
    const db = freshDb();
    const id = await createPasteBook('  My System ', db);
    expect(await db.books.get(id)).toMatchObject({
      title: 'My System',
      format: 'paste',
    });
    expect(await db.chapters.where({ bookId: id }).count()).toBe(1);
    await expect(createPasteBook('  ', db)).rejects.toThrow('title');
  });

  it('adds an example, then continues it', async () => {
    const db = freshDb();
    const bookId = await createPasteBook('Book', db);
    const { exampleId, nodeId } = await savePastedMoves(
      {
        bookId,
        tree: parseText('1.e4 e5 2.Nf3').tree,
        source: 'initial',
        page: 87,
      },
      db,
    );
    const example = (await db.examples.get(exampleId))!;
    expect(example).toMatchObject({
      label: 'Example 1',
      page: 87,
      start: { fen: START_FEN, source: 'initial' },
    });
    expect(nodeId).toBe(endOfMainLine(example.tree));

    const more = parseText('2...Nc6 3.Bb5', {
      startFen: fenAt(example.tree, nodeId),
      source: 'continued',
    });
    await savePastedMoves(
      { bookId, exampleId, at: nodeId, tree: more.tree },
      db,
    );
    const grown = (await db.examples.get(exampleId))!;
    expect(mainLine(grown.tree).map((m) => m.san)).toEqual([
      'e4',
      'e5',
      'Nf3',
      'Nc6',
      'Bb5',
    ]);
    expect(mainLine(grown.tree).every((m) => m.source === 'book')).toBe(true);
  });

  it('round-trips through export and import', async () => {
    const db = freshDb();
    const bookId = await createPasteBook('Book', db);
    await savePastedMoves(
      { bookId, tree: parseText('1.e4 (1.d4 d5) e5').tree, source: 'initial' },
      db,
    );
    const other = freshDb();
    await importData(
      other,
      parseExportFile(JSON.stringify(await exportData(db))),
    );
    const [before] = await db.examples.toArray();
    const [after] = await other.examples.toArray();
    expect(after.tree).toEqual(before.tree);
  });

  it('refuses books and examples that are gone', async () => {
    const { tree } = parseText('1.e4');
    await expect(
      savePastedMoves({ bookId: 9, tree, source: 'initial' }, freshDb()),
    ).rejects.toThrow('gone');
  });
});

describe('file books', () => {
  const file = {
    info: {
      format: 'pdf' as const,
      pageCount: 101,
      chapters: [
        { title: 'Openings', page: 5 },
        { title: 'Endings', page: 60 },
      ],
    },
    title: 'A book',
    hash: 'abc',
    blob: new Blob(['%PDF-']),
  };

  it('stores the book and files examples under the right chapter', async () => {
    const db = freshDb();
    const bookId = await addFileBook(file, db);
    expect((await findBookByHash('abc', db))?.id).toBe(bookId);
    expect(await findBookByHash('xyz', db)).toBeUndefined();

    const { tree } = parseText('1.e4');
    const titles = [];
    for (const page of [2, 30, 61]) {
      const { exampleId } = await savePastedMoves(
        { bookId, tree, page, source: 'initial' },
        db,
      );
      const example = await db.examples.get(exampleId);
      titles.push((await db.chapters.get(example!.chapterId))?.title);
    }
    expect(titles).toEqual(['Openings', 'Openings', 'Endings']);
  });

  it('keeps reading progress', async () => {
    const db = freshDb();
    const bookId = await addFileBook(file, db);
    await saveProgress(bookId, { page: 51 }, db);
    expect((await db.books.get(bookId))?.progress).toEqual({
      page: 51,
      pct: 50,
    });
  });

  it('takes only its own file back', async () => {
    const db = freshDb();
    const bookId = await addFileBook(file, db);
    expect(await attachFile(bookId, file.blob, 'other', db)).toBe(false);
    expect(await attachFile(bookId, file.blob, 'abc', db)).toBe(true);
  });

  it('deletes everything but the notes', async () => {
    const db = freshDb();
    const bookId = await addFileBook(file, db);
    const other = await createPasteBook('Other', db);
    const { tree } = parseText('1.e4');
    for (const id of [bookId, other]) {
      await savePastedMoves({ bookId: id, tree, source: 'initial' }, db);
    }
    const note = { positionKey: 'k', fen: '', body: '', tags: [], shapes: [] };
    await db.notes.add({
      ...note,
      bookId,
      createdAt: 0,
      updatedAt: 0,
    } as never);
    await deleteBook(bookId, db);
    expect(await db.books.count()).toBe(1);
    expect(await db.chapters.count()).toBe(1);
    expect(await db.examples.count()).toBe(1);
    expect(await db.notes.count()).toBe(1);
  });
});

describe('examples read from the book', () => {
  it('are kept once for each place, and updated', async () => {
    const db = freshDb();
    const bookId = await createPasteBook('Test', db);
    const tree = (san: string): MoveTree => {
      const added = addMove(createTree(), null, { san }, 'book');
      if ('error' in added) throw new Error(added.error);
      return added.tree;
    };
    const read = { bookId, page: 2, textStart: 40, title: 'Game 1' };
    const id = await saveReadExample({ ...read, tree: tree('e4') }, db);
    const again = await saveReadExample(
      { ...read, tree: tree('d4'), fixes: { 4: 'd4' } },
      db,
    );
    expect(again).toBe(id);
    const other = { ...read, textStart: 90, tree: tree('c4') };
    expect(await saveReadExample(other, db)).not.toBe(id);
    expect(await db.examples.get(id)).toMatchObject({
      label: 'Game 1',
      page: 2,
      fixes: { 4: 'd4' },
      tree: { root: [{ san: 'd4' }] },
    });
  });
});
