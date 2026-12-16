import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { getNode, nextGivenMove } from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';

import { useExample, useSaveExampleTree } from '../api';
import { exampleTitle } from '@/lib/books/labels';
import { pageLabel } from '@/lib/books/labels';

type ReaderExampleProps = {
  book: Book;
  example: Example;
  search: MoveSearch;
  onNavigate: (search: MoveSearch, options: { replace: boolean }) => void;
  onClose: () => void;
};

/**
 * An example on the board, beside the book it came from. Read afresh each time
 * it opens, because adding moves from the book changes it.
 */
export function ReaderExample({
  exampleId,
  fallback,
  ...props
}: Omit<ReaderExampleProps, 'example'> & {
  exampleId: number;
  /** Shown if the example is gone. */
  fallback: ReactNode;
}) {
  const example = useExample(props.book.id, exampleId);
  if (example === undefined) return null;
  if (example === null) return fallback;
  return <LoadedExample {...props} example={example} />;
}

function LoadedExample({
  book,
  example,
  search,
  onNavigate,
  onClose,
}: ReaderExampleProps) {
  const saveTree = useSaveExampleTree(example.id);
  const [engineOn, setEngineOn] = useState(false);
  const moves = useMoveTree({
    initialTree: example.tree,
    search,
    onNavigate,
    onSave: (tree) =>
      saveTree.mutate(tree, {
        onError: () => toast("Your move couldn't be saved on this device."),
      }),
  });
  const current = getNode(moves.tree, moves.currentId);
  const fen = current?.fenAfter ?? moves.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="w-full font-semibold break-words">
          {exampleTitle(example)}
        </h2>
        <EngineToggle on={engineOn} onChange={setEngineOn} />
        <SavePosition
          variant="secondary"
          fen={fen}
          move={current}
          source={{
            bookId: book.id,
            exampleId: example.id,
            ...(example.page && { page: example.page }),
          }}
          nextMove={nextGivenMove(moves.tree, moves.currentId)?.san}
          drawn={drawn}
          onSaved={clearDrawn}
        />
        <Button variant="ghost" onClick={onClose}>
          All examples
        </Button>
      </div>
      <BoardWorkspace
        {...moves}
        {...board}
        stacked
        engineOn={engineOn}
        meta={
          example.page ? pageLabel(book, example.page).toLowerCase() : undefined
        }
      >
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
      </BoardWorkspace>
    </>
  );
}
