import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { exampleTitle } from '@/lib/books/labels';
import { getNode, moveLabel, type NodeId } from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';
import type { SectionText } from '@/lib/epub/text';

import { answersFor, useCorrectExample } from '../hooks/use-correct-example';
import type { FoundExample } from '../hooks/use-section';
import { newStart, resolveStart } from '../lib/start';
import { StartPicker } from './start-picker';

type SetStartProps = {
  book: Book;
  page: number;
  found: FoundExample;
  section: SectionText;
  /** Where the board is now, to carry on from. */
  from?: { example: Example; at: NodeId };
  onCancel: () => void;
  onSaved: (exampleId: number) => void;
};

/** Say which position a line in the book starts from (B7). */
export function SetStart({
  book,
  page,
  found,
  section,
  from,
  onCancel,
  onSaved,
}: SetStartProps) {
  const { correct } = useCorrectExample(book, page);
  // Its own position is no use: that's the one being set.
  const other = from && from.example.id !== found.saved?.id ? from : undefined;
  const [start, setStart] = useState(() =>
    newStart(other ? 'continued' : 'setup'),
  );
  const move = other && getNode(other.example.tree, other.at);
  const resolved = resolveStart(
    start,
    move?.fenAfter ?? other?.example.tree.startFen,
  );

  return (
    <>
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 font-semibold break-words">
          Where {found.title ?? 'this line'} starts
        </h2>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      <p className="text-dim">
        Set up the position from the book's diagram, or carry on from another
        example. The moves are then checked from there.
      </p>
      <StartPicker
        value={start}
        onChange={setStart}
        continueLabel={
          other &&
          `${exampleTitle(other.example)}, ${move ? `after ${moveLabel(move)}` : 'from its start'}`
        }
      />
      {'error' in resolved && start.source === 'setup' && (
        <p role="alert" className="text-error">
          ✗ {resolved.error}
        </p>
      )}
      <Button
        variant="primary"
        className="self-start"
        disabled={'error' in resolved}
        onClick={() => {
          if ('error' in resolved) return;
          correct(
            section,
            found,
            {
              fixes: answersFor(found).fixes,
              startFen: resolved.fen,
              source: start.source,
            },
            onSaved,
          );
        }}
      >
        Read the moves from here
      </Button>
    </>
  );
}
