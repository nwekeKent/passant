import { createFileRoute } from '@tanstack/react-router';

import { PasteMovesPage, type PasteSearch } from '@/features/books/pages';
import { parseMoveSearch } from '@/hooks';

export const Route = createFileRoute('/books/$bookId/paste')({
  validateSearch: (search): PasteSearch => ({
    ...parseMoveSearch(search),
    ...(Number.isInteger(search.example) && {
      example: search.example as number,
    }),
  }),
  staticData: { focusMode: true },
  component: Paste,
});

function Paste() {
  const { bookId } = Route.useParams();
  return <PasteMovesPage bookId={Number(bookId)} search={Route.useSearch()} />;
}
