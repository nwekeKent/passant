import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';

import type { MoveTree } from '@/lib/chess/move-tree';
import {
  createPasteBook,
  db,
  savePastedMoves,
  saveReadExample,
  setGuess,
  saveProgress,
  type Book,
  type PastedMoves,
  type ReadMoves,
} from '@/lib/db';

// These only touch this device, so they must not wait for a connection.

export function useCreateBook() {
  return useMutation({
    networkMode: 'always',
    mutationFn: (title: string) => createPasteBook(title),
  });
}

export function useSavePastedMoves() {
  return useMutation({
    networkMode: 'always',
    mutationFn: (pasted: PastedMoves) => savePastedMoves(pasted),
  });
}

export function useSaveReadExample() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async (read: () => Promise<ReadMoves>) =>
      saveReadExample(await read()),
  });
}

/** Remember for this book whether to guess the moves. */
export function useSetGuess(bookId: number) {
  return useMutation({
    networkMode: 'always',
    mutationFn: (guess: boolean) => setGuess(bookId, guess),
  });
}

/** Save the reader's own variations in an example. */
export function useSaveExampleTree(exampleId: number) {
  return useMutation({
    networkMode: 'always',
    // In order, so an earlier tree can't land on top of a later one.
    scope: { id: `example-tree-${exampleId}` },
    mutationFn: (tree: MoveTree) =>
      db.examples
        .where('id')
        .equals(exampleId)
        .modify((example) => {
          example.tree = tree;
        }),
  });
}

/** Remember where reading stopped, whenever it moves on. */
export function useSaveProgress(
  bookId: number,
  { page, exampleId, nodeId }: Omit<Book['progress'], 'pct'>,
) {
  useEffect(() => {
    void saveProgress(bookId, { page, exampleId, nodeId });
  }, [bookId, page, exampleId, nodeId]);
}
