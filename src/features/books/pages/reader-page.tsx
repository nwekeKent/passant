import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';

import { useBook, useChapters, useExamples } from '../api';
import { NotFound } from '../components/not-found';
import { Reader, type ReaderSearch } from '../components/reader';

export function ReaderPage({
  bookId,
  search,
}: {
  bookId: number;
  search: ReaderSearch;
}) {
  const book = useBook(bookId);
  const chapters = useChapters(bookId);
  const examples = useExamples(bookId);
  if (book === null || book?.format === 'paste')
    return <NotFound what="book" />;
  if (!book || !chapters || !examples) return null;

  // Opened without a place: carry on where reading stopped.
  const { page, exampleId, nodeId } = book.progress;
  const place: ReaderSearch = search.page
    ? search
    : { page, example: exampleId, node: nodeId };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        className="max-sm:px-4 max-sm:py-1 max-sm:[&_h1]:truncate max-sm:[&_h1]:text-body max-sm:[&_p]:hidden"
        title={book.title}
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
              Examples and details
            </Link>
          </>
        }
      />
      <Reader
        key={book.id}
        book={book}
        chapters={chapters}
        examples={examples}
        search={place}
      />
    </div>
  );
}
