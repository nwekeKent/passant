import { createFileRoute } from '@tanstack/react-router';

import { BookPage } from '@/features/books/pages';

export const Route = createFileRoute('/books/$bookId/')({
  component: Book,
});

function Book() {
  return <BookPage bookId={Number(Route.useParams().bookId)} />;
}
