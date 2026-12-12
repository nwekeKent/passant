import { createFileRoute } from '@tanstack/react-router';

import { BooksPage } from '@/features/books';

export const Route = createFileRoute('/books')({
  component: BooksPage,
});
