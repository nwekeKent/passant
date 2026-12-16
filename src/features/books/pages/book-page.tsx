import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { countMoves } from '@/lib/chess/move-tree';

import { useBook, useExamples } from '../api';
import { BookActions } from '../components/book-actions';
import { DeleteExample } from '../components/delete-example';
import { NotFound } from '../components/not-found';
import { exampleTitle } from '../lib/example-title';
import { pageLabel } from '../lib/page-label';

export function BookPage({ bookId }: { bookId: number }) {
  const book = useBook(bookId);
  const examples = useExamples(bookId);
  if (book === null) return <NotFound what="book" />;
  if (!book || !examples) return null;

  const hasPages = book.format !== 'paste';

  return (
    <>
      <PageHeader
        title={book.title}
        breadcrumb={
          <Link to="/books" className="hover:underline">
            Books
          </Link>
        }
        actions={
          <>
            <Link
              to="/books/$bookId/paste"
              params={{ bookId: String(bookId) }}
              className={buttonVariants({
                variant: hasPages ? 'secondary' : 'primary',
              })}
            >
              Paste moves
            </Link>
            {hasPages && (
              <Link
                to="/books/$bookId/read"
                params={{ bookId: String(bookId) }}
                className={buttonVariants({ variant: 'primary' })}
              >
                {book.progress.pct > 0 ? 'Keep reading' : 'Read'}
              </Link>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-[22px] p-6 desk:p-7">
        {examples.length === 0 ? (
          <p className="text-dim">
            {hasPages
              ? 'No examples yet. Select moves while you read and they show up here.'
              : 'Nothing here yet. Paste a passage and it becomes the first example.'}
          </p>
        ) : (
          <Card className="max-w-3xl overflow-hidden" aria-label="Examples">
            <ul className="divide-y divide-line-soft">
              {examples.map((example) => {
                const moves = countMoves(example.tree);
                return (
                  <li key={example.id} className="flex items-center">
                    <Link
                      {...(hasPages && example.page
                        ? {
                            to: '/books/$bookId/read',
                            params: { bookId: String(bookId) },
                            search: { page: example.page, example: example.id },
                          }
                        : {
                            to: '/books/$bookId/read/$exampleId',
                            params: {
                              bookId: String(bookId),
                              exampleId: String(example.id),
                            },
                          })}
                      className="flex min-h-11 min-w-0 flex-1 flex-wrap items-baseline gap-x-4 px-4 py-3 -outline-offset-2 hover:bg-raised"
                    >
                      <span className="font-semibold">
                        {exampleTitle(example)}
                      </span>
                      {example.page && (
                        <span className="text-meta text-muted-foreground">
                          {pageLabel(book, example.page)}
                        </span>
                      )}
                      <span className="ml-auto font-mono text-data text-muted-foreground">
                        {moves} {moves === 1 ? 'move' : 'moves'}
                      </span>
                    </Link>
                    <DeleteExample example={example} />
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        <BookActions book={book} />
      </div>
    </>
  );
}
