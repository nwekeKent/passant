import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ClipboardTextIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle, GuessPrompt } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { PractiseLine } from '@/features/study';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { getNode, nextGivenMove } from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';

import { useSaveExampleTree, useSaveProgress } from '../api';
import { useGuess, useGuessProgress } from '../hooks/use-guess';
import { GuessToggle } from './guess-toggle';
import { exampleTitle } from '@/lib/books/labels';

/** An example on the board. */
export function ExampleBoard({
  book,
  example,
  search,
}: {
  book: Book;
  example: Example;
  search: MoveSearch;
}) {
  const navigate = useNavigate();
  const saveTree = useSaveExampleTree(example.id);
  const [engineOn, setEngineOn] = useState(false);
  const bookId = String(book.id);
  const moves = useMoveTree({
    initialTree: example.tree,
    search,
    onNavigate: (next, { replace }) =>
      void navigate({
        to: '/books/$bookId/read/$exampleId',
        params: { bookId, exampleId: String(example.id) },
        search: next,
        replace,
      }),
    onSave: (tree) =>
      saveTree.mutate(tree, {
        onError: () => toast("Your move couldn't be saved on this device."),
      }),
  });
  const guess = useGuess(
    moves,
    useGuessProgress(!!book.guess, example, moves.currentId),
  );
  const current = getNode(moves.tree, moves.currentId);
  const fen = current?.fenAfter ?? moves.tree.startFen;
  useSaveProgress(book.id, {
    page: example.page ?? book.progress.page,
    exampleId: example.id,
    nodeId: moves.currentId ?? undefined,
  });
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);

  return (
    <>
      <PageHeader
        title={exampleTitle(example)}
        breadcrumb={
          <>
            <Link to="/books" className="hover:underline">
              Books
            </Link>{' '}
            ›{' '}
            <Link
              to="/books/$bookId"
              params={{ bookId }}
              className="hover:underline"
            >
              {book.title}
            </Link>
          </>
        }
        actions={
          <>
            <Link
              to="/books/$bookId/paste"
              params={{ bookId }}
              search={{ ...search, example: example.id }}
              className={buttonVariants()}
            >
              <ClipboardTextIcon aria-hidden />
              Paste more
            </Link>
            <GuessToggle book={book} />
            {!guess.asking && (
              <EngineToggle on={engineOn} onChange={setEngineOn} />
            )}
            <SavePosition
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
          </>
        }
      />
      <BoardWorkspace
        {...moves}
        {...board}
        tree={guess.tree}
        playMove={guess.playMove}
        hidden={guess.hidden}
        // Neither the engine nor a note may give the move away.
        engineOn={engineOn && !guess.asking}
        shapes={guess.asking ? undefined : board.shapes}
        peek={guess.peek}
        prompt={
          <GuessPrompt
            {...guess.prompt}
            onLook={engineOn ? guess.lookAtMine : undefined}
          />
        }
        meta={example.page ? `page ${example.page}` : undefined}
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
