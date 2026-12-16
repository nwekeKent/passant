import 'fake-indexeddb/auto';

import JSZip from 'jszip';

import { parsePgn } from '@/lib/chess/pgn';
import { parseText } from '@/lib/parser/parse';

import { exportArchive, packArchive, readArchive } from './archive';
import { createPasteBook, savePastedMoves } from './books';
import { addNoteCard, gradeCard } from './cards';
import { clearData } from './clear';
import { exportData } from './export';
import { savePgnGames } from './games';
import { importData } from './import';
import { saveNote } from './notes';
import { PassantDB } from './schema';

const asFile = (data: ArrayBuffer) => ({ arrayBuffer: async () => data });

async function used() {
  const db = new PassantDB(`archive-test-${crypto.randomUUID()}`);
  const bookId = await createPasteBook('My System', db);
  await savePastedMoves(
    {
      bookId,
      tree: parseText('1.e4 e5 (1...c5) 2.Nf3').tree,
      page: 3,
      source: 'initial',
    },
    db,
  );
  await savePgnGames(parsePgn('[White "A"]\n\n1. d4 d5 *'), db);
  const fen = parseText('1.e4').tree.root[0].fenAfter;
  const id = await saveNote(
    fen,
    { title: 'Idea', body: 'Take the centre', tags: [], shapes: [] },
    {},
    db,
  );
  await addNoteCard({ id, fen }, 'e5', db);
  const [card] = await db.cards.toArray();
  await gradeCard(card.id, 3, db);
  return db;
}

describe('archive', () => {
  it('brings everything back after deleting it', async () => {
    const db = await used();
    const before = (await exportData(db)).tables;
    const { data } = await exportArchive(false, db);
    await clearData(db);
    expect((await exportData(db)).tables.notes).toEqual([]);

    const { file, bookFiles } = await readArchive(asFile(data));
    expect(bookFiles.size).toBe(0);
    await importData(db, file);
    // Records get new numbers, so compare what comes out the other side.
    const fresh = new PassantDB('archive-fresh');
    await importData(fresh, await exportData(db));
    expect((await exportData(fresh)).tables).toEqual(before);
  });

  it('has the moves as PGN', async () => {
    const { data } = await exportArchive(false, await used());
    const zip = await JSZip.loadAsync(data);
    const pgn = await zip.file('examples.pgn')!.async('string');
    expect(pgn).toContain('[Event "My System"]');
    expect(pgn).toContain('1. e4 e5 ( 1... c5 ) 2. Nf3');
    expect(await zip.file('games.pgn')!.async('string')).toContain('1. d4 d5');
  });

  it('carries book files when asked', async () => {
    const db = await used();
    const file = await exportData(db);
    const [book] = file.tables.books;
    book.format = 'epub';
    const bytes = new TextEncoder().encode('a book').buffer;
    const data = await packArchive({
      file,
      bookFiles: new Map([[book.id, asFile(bytes) as Blob]]),
    });
    const read = await readArchive(asFile(data));
    expect(read.bookFiles.get(book.id)).toMatchObject({
      size: 6,
      type: 'application/epub+zip',
    });
  });

  it('reads earlier exports, and refuses other files', async () => {
    const encode = (text: string) =>
      asFile(new TextEncoder().encode(text).buffer);
    const file = await exportData(await used());
    const old = await readArchive(encode(JSON.stringify(file)));
    expect(old.file).toEqual(file);
    await expect(readArchive(encode('hello'))).rejects.toThrow('JSON');
    const zip = new JSZip().file('a.txt', 'a');
    const other = await zip.generateAsync({ type: 'arraybuffer' });
    await expect(readArchive(asFile(other))).rejects.toThrow('Passant export');
  });
});
