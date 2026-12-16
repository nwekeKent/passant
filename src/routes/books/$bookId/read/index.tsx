import { createFileRoute } from '@tanstack/react-router';

import { ReaderPage } from '@/features/books/pages';
import { type ReaderSearch } from '@/features/books';
import { parseMoveSearch } from '@/hooks';

export const Route = createFileRoute('/books/$bookId/read/')({
  validateSearch: (search): ReaderSearch => ({
    ...parseMoveSearch(search),
    ...(Number.isInteger(search.page) && { page: search.page as number }),
    ...(Number.isInteger(search.example) && {
      example: search.example as number,
    }),
  }),
  staticData: { focusMode: true },
  component: Read,
});

function Read() {
  const { bookId } = Route.useParams();
  return <ReaderPage bookId={Number(bookId)} search={Route.useSearch()} />;
}
