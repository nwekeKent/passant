import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { findCurrentMove, type MoveSearch } from '@/hooks';

import { useBook, useExample, useExamples } from '../api';
import { NotFound } from '../components/not-found';
import { PasteMoves } from '../components/paste-moves';

export type PasteSearch = MoveSearch & {
  /** The example to continue, at `ply` or `node`. */
  example?: number;
};

export function PasteMovesPage({
  bookId,
  search,
}: {
  bookId: number;
  search: PasteSearch;
}) {
  const book = useBook(bookId);
  const examples = useExamples(bookId);
  const example = useExample(bookId, search.example);
  if (book === null) return <NotFound what="book" />;
  if (!book || !examples || example === undefined) return null;
  return (
    <>
      <PageHeader
        title="Paste moves"
        breadcrumb={
          <>
            <Link to="/books" className="hover:underline">
              Books
            </Link>{' '}
            ›{' '}
            <Link
              to="/books/$bookId"
              params={{ bookId: String(bookId) }}
              className="hover:underline"
            >
              {book.title}
            </Link>
          </>
        }
      />
      <PasteMoves
        book={book}
        exampleCount={examples.length}
        from={
          example
            ? { example, at: findCurrentMove(example.tree, search) }
            : undefined
        }
      />
    </>
  );
}
