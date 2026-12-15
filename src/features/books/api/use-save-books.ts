import { useMutation } from '@tanstack/react-query';

import type { MoveTree } from '@/lib/chess/move-tree';
import {
  createPasteBook,
  db,
  savePastedMoves,
  type PastedMoves,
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
