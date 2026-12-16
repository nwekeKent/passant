import { graft, type MoveTree, type NodeId } from '@/lib/chess/move-tree';

import type { BookFile } from '@/lib/books';

import { db as defaultDb, type PassantDB } from './schema';
import type { Book, Chapter, Example, New } from './types';

/** Covers come in six colours (DESIGN_SYSTEM.md, BookCover). */
export const COVER_COLORS = 6;

/** A book you fill by pasting, with one chapter for what you paste. */
export async function createPasteBook(
  title: string,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<number> {
  const name = title.trim();
  if (!name) throw new Error('A book needs a title');
  return db.transaction('rw', db.books, db.chapters, async () => {
    const book: New<Book> = {
      title: name,
      format: 'paste',
      coverColor: (await db.books.count()) % COVER_COLORS,
      progress: { pct: 0 },
      createdAt: now,
      updatedAt: now,
    };
    const bookId = await db.books.add(book as Book);
    await addChapter(db, bookId);
    return bookId;
  });
}

async function addChapter(db: PassantDB, bookId: number): Promise<number> {
  const chapter: New<Chapter> = {
    bookId,
    order: 0,
    title: 'Pasted examples',
    parseState: 'ready',
    issues: 0,
  };
  return db.chapters.add(chapter as Chapter);
}

/** Put an imported EPUB or PDF on the shelf, file included. */
export async function addFileBook(
  { info, title, hash, blob }: BookFile,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<number> {
  return db.transaction('rw', db.books, db.chapters, async () => {
    const book: New<Book> = {
      title,
      ...(info.author && { author: info.author }),
      ...(info.isbn && { isbn: info.isbn }),
      format: info.format,
      coverColor: (await db.books.count()) % COVER_COLORS,
      fileBlob: blob,
      fileHash: hash,
      pageCount: info.pageCount,
      progress: { pct: 0, page: 1 },
      createdAt: now,
      updatedAt: now,
    };
    const bookId = await db.books.add(book as Book);
    const chapters = info.chapters.length
      ? info.chapters
      : [{ title: 'Whole book', page: 1 }];
    await db.chapters.bulkAdd(
      chapters.map(
        (chapter, order) =>
          ({
            ...chapter,
            bookId,
            order,
            parseState: 'ready',
            issues: 0,
          }) satisfies New<Chapter> as Chapter,
      ),
    );
    return bookId;
  });
}

export async function findBookByHash(
  hash: string,
  db: PassantDB = defaultDb,
): Promise<Book | undefined> {
  return db.books.filter((book) => book.fileHash === hash).first();
}

/** Give a book its file back, e.g. after an import from another device. */
export async function attachFile(
  bookId: number,
  file: Blob,
  hash: string,
  db: PassantDB = defaultDb,
): Promise<boolean> {
  const book = await db.books.get(bookId);
  if (!book || (book.fileHash && book.fileHash !== hash)) return false;
  await db.books.update(bookId, { fileBlob: file, fileHash: hash });
  return true;
}

export async function renameBook(
  bookId: number,
  title: string,
  db: PassantDB = defaultDb,
): Promise<void> {
  const name = title.trim();
  if (!name) throw new Error('A book needs a title');
  await db.books.update(bookId, { title: name });
}

/**
 * Remove a book with its chapters, examples and practice cards. Notes stay:
 * they're the reader's own, and come back wherever the position does.
 */
export async function deleteBook(
  bookId: number,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.transaction(
    'rw',
    [db.books, db.chapters, db.examples, db.notes, db.cards],
    async () => {
      const noteIds = await db.notes.where({ bookId }).primaryKeys();
      await db.cards
        .filter(
          (card) => card.kind !== 'blunder' && noteIds.includes(card.refId),
        )
        .delete();
      await db.examples.where({ bookId }).delete();
      await db.chapters.where({ bookId }).delete();
      await db.books.delete(bookId);
    },
  );
}

export async function deleteExample(
  exampleId: number,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.examples.delete(exampleId);
}

/** Remember where reading stopped. */
export async function saveProgress(
  bookId: number,
  { page, exampleId, nodeId }: Omit<Book['progress'], 'pct'>,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<void> {
  const book = await db.books.get(bookId);
  if (!book) return;
  const { pageCount } = book;
  // On page 1 nothing has been read yet; on the last, all of it.
  const pct =
    page && pageCount && pageCount > 1
      ? Math.round(((page - 1) / (pageCount - 1)) * 100)
      : book.progress.pct;
  await db.books.update(bookId, {
    progress: {
      pct,
      ...(page && { page }),
      ...(exampleId && { exampleId }),
      ...(nodeId && { nodeId }),
    },
    updatedAt: now,
  });
}

export type ReadMoves = {
  bookId: number;
  /** Section of the EPUB, and where in its text the example starts. */
  page: number;
  textStart: number;
  title?: string;
  tree: MoveTree;
  source?: Example['start']['source'];
  fixes?: Example['fixes'];
};

/**
 * Keep an example read from the book's own text, so it can be opened. The one
 * already saved for that place is brought up to date.
 */
export async function saveReadExample(
  {
    bookId,
    page,
    textStart,
    title,
    tree,
    source = 'initial',
    fixes,
  }: ReadMoves,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<number> {
  return db.transaction(
    'rw',
    [db.books, db.chapters, db.examples],
    async () => {
      if (!(await db.books.get(bookId))) throw new Error('That book is gone');
      await db.books.update(bookId, { updatedAt: now });
      const read = {
        tree,
        start: { fen: tree.startFen, source },
        ...(fixes && { fixes }),
      };
      const saved = await db.examples
        .where({ bookId })
        .filter((e) => e.page === page && e.textStart === textStart)
        .first();
      if (saved) {
        await db.examples.put({ ...saved, ...read });
        return saved.id;
      }
      const order = await db.examples.where({ bookId }).count();
      const example: New<Example> = {
        ...read,
        chapterId: await chapterAt(db, bookId, page),
        bookId,
        order,
        label: title || `Example ${order + 1}`,
        page,
        textStart,
      };
      return db.examples.add(example as Example);
    },
  );
}

/** The chapter a page is in. Without a page, the last one. */
async function chapterAt(
  db: PassantDB,
  bookId: number,
  page?: number,
): Promise<number> {
  const chapters = await db.chapters.where({ bookId }).sortBy('order');
  const chapter =
    chapters.findLast((c) => page && c.page && c.page <= page) ??
    (page && chapters[0]?.page ? chapters[0] : chapters.at(-1));
  return chapter?.id ?? (await addChapter(db, bookId));
}

/** Turn guess the move on or off for a book (B5). */
export async function setGuess(
  bookId: number,
  guess: boolean,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.books.update(bookId, { guess });
}

export type PastedMoves = {
  bookId: number;
  tree: MoveTree;
  page?: number;
} & (
  | {
      /** Add to this example, after `at`. */
      exampleId: number;
      at: NodeId;
    }
  | { label?: string; source: 'initial' | 'fen' | 'setup' }
);

/** Save pasted moves as a new example, or into an existing one. */
export async function savePastedMoves(
  pasted: PastedMoves,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<{ exampleId: number; nodeId: NodeId }> {
  return db.transaction(
    'rw',
    [db.books, db.chapters, db.examples],
    async () => {
      const { bookId } = pasted;
      const book = await db.books.get(bookId);
      if (!book) throw new Error('That book is gone');

      let exampleId: number;
      let nodeId: NodeId;
      if ('exampleId' in pasted) {
        exampleId = pasted.exampleId;
        const example = await db.examples.get(exampleId);
        if (!example) throw new Error('That example is gone');
        const grafted = graft(example.tree, pasted.at, pasted.tree, 'book');
        nodeId = grafted.endId;
        await db.examples.put({ ...example, tree: grafted.tree });
      } else {
        const chapterId = await chapterAt(db, bookId, pasted.page);
        const order = await db.examples.where({ bookId }).count();
        const empty: MoveTree = { startFen: pasted.tree.startFen, root: [] };
        const grafted = graft(empty, null, pasted.tree, 'book');
        nodeId = grafted.endId;
        const example: New<Example> = {
          chapterId,
          bookId,
          order,
          label: pasted.label?.trim() || `Example ${order + 1}`,
          ...(pasted.page && { page: pasted.page }),
          start: { fen: grafted.tree.startFen, source: pasted.source },
          tree: grafted.tree,
        };
        exampleId = await db.examples.add(example as Example);
      }
      await db.books.update(bookId, { updatedAt: now });
      return { exampleId, nodeId };
    },
  );
}
