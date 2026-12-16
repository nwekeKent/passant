import { createFileRoute } from '@tanstack/react-router';

import { ExamplePage } from '@/features/books/pages';
import { parseMoveSearch } from '@/hooks';

export const Route = createFileRoute('/books/$bookId/read/$exampleId')({
  validateSearch: parseMoveSearch,
  staticData: { focusMode: true },
  component: Example,
});

function Example() {
  const { bookId, exampleId } = Route.useParams();
  return (
    <ExamplePage
      bookId={Number(bookId)}
      exampleId={Number(exampleId)}
      search={Route.useSearch()}
    />
  );
}
