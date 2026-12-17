import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import {
  BoardWorkspace,
  EngineToggle,
  GuessPrompt,
  type Peek,
} from '@/components/chess';
import { Button } from '@/components/ui/button';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { PractiseLine } from '@/features/study';
import { useMediaQuery, useMoveTree, type MoveSearch } from '@/hooks';
import { getNode, nextGivenMove } from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';

import { useExample, useSaveExampleTree } from '../api';
import { useGuess, type GuessProgress } from '../hooks/use-guess';
import { exampleTitle } from '@/lib/books/labels';
import { pageLabel } from '@/lib/books/labels';

type ReaderExampleProps = {
  book: Book;
  example: Example;
  search: MoveSearch;
  onNavigate: (search: MoveSearch, options: { replace: boolean }) => void;
  onClose: () => void;
  guessing: GuessProgress;
  /** A move only mentioned in the text, while it's pointed at. */
  peek?: Peek;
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
  // What the reader says about the text changes the moves that were read.
  const reading = JSON.stringify([example.tree.startFen, example.fixes]);
  return <LoadedExample key={reading} {...props} example={example} />;
}

function LoadedExample({
  book,
  example,
  search,
  onNavigate,
  onClose,
  guessing,
  peek,
}: ReaderExampleProps) {
  const saveTree = useSaveExampleTree(example.id);
  const [engineOn, setEngineOn] = useState(false);
  const wide = useMediaQuery('(min-width: 1024px)');
  const moves = useMoveTree({
    initialTree: example.tree,
    search,
    onNavigate,
    onSave: (tree) =>
      saveTree.mutate(tree, {
        onError: () => toast("Your move couldn't be saved on this device."),
      }),
  });
  const guess = useGuess(moves, guessing);
  const current = getNode(moves.tree, moves.currentId);
  const fen = current?.fenAfter ?? moves.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);

  // Above the board, or below it on a phone, where the board comes first.
  const heading = (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="w-full font-semibold break-words">
        {exampleTitle(example)}
      </h2>
      {!guess.asking && <EngineToggle on={engineOn} onChange={setEngineOn} />}
      <SavePosition
        variant="secondary"
        fen={fen}
        move={current}
        source={{
          bookId: book.id,
          exampleId: example.id,
          ...(example.page && { page: example.page }),
        }}
        nextMove={
          guess.asking
            ? undefined
            : nextGivenMove(moves.tree, moves.currentId)?.san
        }
        drawn={drawn}
        onSaved={clearDrawn}
      />
      <Button variant="ghost" onClick={onClose}>
        All examples
      </Button>
    </div>
  );

  return (
    <>
      {wide && heading}
      <BoardWorkspace
        {...moves}
        {...board}
        stacked
        tree={guess.tree}
        playMove={guess.playMove}
        hidden={guess.hidden}
        // Neither the engine nor a note may give the move away.
        engineOn={engineOn && !guess.asking}
        shapes={guess.asking ? undefined : board.shapes}
        peek={guess.peek ?? peek}
        prompt={
          <GuessPrompt
            {...guess.prompt}
            onLook={engineOn ? guess.lookAtMine : undefined}
          />
        }
        meta={
          example.page ? pageLabel(book, example.page).toLowerCase() : undefined
        }
        before={!wide && heading}
      >
        {!guess.asking && (
          <>
            <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
            <PractiseLine {...moves} />
          </>
        )}
      </BoardWorkspace>
    </>
  );
}
