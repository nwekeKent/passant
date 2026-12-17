import { useLiveQuery } from 'dexie-react-hooks';

import { exampleTitle, pageLabel } from '@/lib/books/labels';
import { getNode, moveLabel } from '@/lib/chess/move-tree';
import {
  db,
  findSources,
  listPlayers,
  type Book,
  type NoteWithSource,
} from '@/lib/db';

export type Reading = {
  book: Book;
  /** "Chapter 2 · Example 3 · 12.Nf3 · page 87", with whatever is known. */
  detail: string;
  /** The position on the board when reading stopped. */
  fen?: string;
  lastMove?: string;
  exampleId?: number;
  nodeId?: string;
};

const RECENT_NOTES = 4;

async function findReading(): Promise<Reading | undefined> {
  const book = await db.books.orderBy('updatedAt').last();
  if (!book) return undefined;
  const { exampleId, nodeId, page } = book.progress;
  const example = exampleId ? await db.examples.get(exampleId) : undefined;
  const chapters = await db.chapters.where({ bookId: book.id }).sortBy('order');
  const chapter =
    chapters.length > 1
      ? chapters.findLast((c) => (c.page ?? 1) <= (page ?? 1))
      : undefined;
  const move = example && getNode(example.tree, nodeId ?? null);
  return {
    book,
    detail: [
      chapter?.title,
      example && exampleTitle(example),
      move && moveLabel(move),
      page && pageLabel(book, page).toLowerCase(),
    ]
      .filter(Boolean)
      .join(' · '),
    fen: move?.fenAfter ?? example?.tree.startFen,
    lastMove: move?.uci,
    exampleId: example?.id,
    nodeId: move?.id,
  };
}

/** Where reading stopped and what was saved last. Undefined while loading. */
export function useHome():
  | {
      reading?: Reading;
      notes: NoteWithSource[];
      isNew: boolean;
      /** Your own games have been imported. */
      connected: boolean;
    }
  | undefined {
  return useLiveQuery(async () => {
    const recent = await db.notes
      .orderBy('updatedAt')
      .reverse()
      .limit(RECENT_NOTES)
      .toArray();
    const reading = await findReading();
    const started =
      (await db.cards.count()) + (await db.puzzleAttempts.count()) > 0;
    return {
      reading,
      notes: await findSources(recent),
      connected: (await listPlayers()).some((player) => player.isMe),
      isNew: !reading && recent.length === 0 && !started,
    };
  });
}
