import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { useMoveTree, type MoveSearch } from '@/hooks';
import type { Book, Example } from '@/lib/db';

import { useExample, useSaveExampleTree } from '../api';
import { exampleTitle } from '../lib/example-title';
import { pageLabel } from '../lib/page-label';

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
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 font-semibold break-words">
          {exampleTitle(example)}
        </h2>
        <EngineToggle on={engineOn} onChange={setEngineOn} />
        <Button variant="ghost" onClick={onClose}>
          All examples
        </Button>
      </div>
      <BoardWorkspace
        {...moves}
        stacked
        engineOn={engineOn}
        meta={
          example.page ? pageLabel(book, example.page).toLowerCase() : undefined
        }
      />
    </>
  );
}
