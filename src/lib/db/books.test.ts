import 'fake-indexeddb/auto';

import { endOfMainLine, fenAt, mainLine } from '@/lib/chess/move-tree';
import { START_FEN } from '@/lib/chess/position';
import { parseText } from '@/lib/parser/parse';

import { createPasteBook, savePastedMoves } from './books';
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
