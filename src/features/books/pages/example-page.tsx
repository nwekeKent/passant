import type { MoveSearch } from '@/hooks';

import { useBook, useExample } from '../api';
import { ExampleBoard } from '../components/example-board';
import { NotFound } from '../components/not-found';

export function ExamplePage({
  bookId,
  exampleId,
  search,
}: {
  bookId: number;
  exampleId: number;
  search: MoveSearch;
}) {
  const book = useBook(bookId);
  const example = useExample(bookId, exampleId);
  if (book === null) return <NotFound what="book" />;
  if (example === null) return <NotFound what="example" />;
  if (!book || !example) return null;
  return (
    <ExampleBoard
      key={example.id}
      book={book}
      example={example}
      search={search}
    />
  );
}
