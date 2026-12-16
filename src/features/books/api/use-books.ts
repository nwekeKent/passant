import { useLiveQuery } from 'dexie-react-hooks';

import { db, type Book, type Chapter, type Example } from '@/lib/db';

// Lists are undefined while loading. Single records are also null when
// there's no such record.

/** Every book, the one used last first. */
export function useBooks(): Book[] | undefined {
  return useLiveQuery(
    async () =>
      (await db.books.toArray()).sort((a, b) => b.updatedAt - a.updatedAt),
    [],
  );
}

export function useBook(id: number): Book | null | undefined {
  return useLiveQuery(
    async () =>
      (Number.isInteger(id) ? await db.books.get(id) : undefined) ?? null,
    [id],
  );
}

/** A book's examples in reading order. */
export function useExamples(bookId: number): Example[] | undefined {
  return useLiveQuery(
    async () =>
      Number.isInteger(bookId)
        ? db.examples.where({ bookId }).sortBy('order')
        : [],
    [bookId],
  );
}

export function useExample(
  bookId: number,
  id: number | undefined,
): Example | null | undefined {
  return useLiveQuery(async () => {
    const example = Number.isInteger(id) && (await db.examples.get(id!));
    return example && example.bookId === bookId ? example : null;
  }, [bookId, id]);
}

export function useChapters(bookId: number): Chapter[] | undefined {
  return useLiveQuery(
    async () =>
      Number.isInteger(bookId)
        ? db.chapters.where({ bookId }).sortBy('order')
        : [],
    [bookId],
  );
}
