import { graft, type MoveTree, type NodeId } from '@/lib/chess/move-tree';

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
        const chapters = await db.chapters.where({ bookId }).sortBy('order');
        const chapterId = chapters.at(-1)?.id ?? (await addChapter(db, bookId));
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
