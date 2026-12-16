import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ClipboardTextIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { getNode, nextGivenMove } from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';

import { useSaveExampleTree, useSaveProgress } from '../api';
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
            <EngineToggle on={engineOn} onChange={setEngineOn} />
            <SavePosition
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
          </>
        }
      />
      <BoardWorkspace
        {...moves}
        {...board}
        engineOn={engineOn}
        meta={example.page ? `page ${example.page}` : undefined}
      >
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
      </BoardWorkspace>
    </>
  );
}
