import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ClipboardTextIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { useMoveTree, type MoveSearch } from '@/hooks';
import type { Book, Example } from '@/lib/db';

import { useSaveExampleTree } from '../api';
import { exampleTitle } from '../lib/example-title';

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
          </>
        }
      />
      <BoardWorkspace
        {...moves}
        engineOn={engineOn}
        meta={example.page ? `page ${example.page}` : undefined}
      />
    </>
  );
}
