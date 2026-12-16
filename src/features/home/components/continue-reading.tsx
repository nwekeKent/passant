import { Link } from '@tanstack/react-router';

import { MiniBoard } from '@/components/chess';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import type { Reading } from '../api';

/** The exact place reading stopped, and the way back to it (H1). */
export function ContinueReading({ reading }: { reading: Reading }) {
  const { book, detail, fen, lastMove, exampleId, nodeId } = reading;
  const { pct } = book.progress;
  const bookId = String(book.id);
  const className = buttonVariants({
    variant: 'primary',
    className: 'self-start',
  });
  return (
    <Card className="flex flex-col gap-5 p-5 sm:flex-row">
      {fen && (
        <MiniBoard
          fen={fen}
          lastMove={lastMove}
          label="Where you stopped"
          className="w-full max-w-[200px] shrink-0"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="eyebrow text-muted-foreground">Continue reading</p>
        <h2 className="mt-1 font-serif text-book-title font-semibold break-words">
          {book.title}
        </h2>
        {book.author && <p className="text-dim">{book.author}</p>}
        {detail && <p className="mt-1.5 break-words text-dim">{detail}</p>}
        {pct > 0 && (
          <div className="mt-3 flex max-w-xs items-center gap-2.5">
            <div
              role="progressbar"
              aria-label="Read"
              aria-valuenow={pct}
              className="h-[5px] flex-1 overflow-hidden rounded-full bg-line"
            >
              <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-data text-muted-foreground">
              {pct}%
            </span>
          </div>
        )}
        <div className="mt-auto pt-5">
          {book.format !== 'paste' ? (
            <Link
              to="/books/$bookId/read"
              params={{ bookId }}
              className={className}
            >
              Keep reading
            </Link>
          ) : exampleId ? (
            <Link
              to="/books/$bookId/read/$exampleId"
              params={{ bookId, exampleId: String(exampleId) }}
              search={nodeId ? { node: nodeId } : {}}
              className={className}
            >
              Keep reading
            </Link>
          ) : (
            <Link to="/books/$bookId" params={{ bookId }} className={className}>
              Open book
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
