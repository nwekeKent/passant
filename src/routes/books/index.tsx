import { createFileRoute } from '@tanstack/react-router';

import { ShelfPage } from '@/features/books/pages';

export const Route = createFileRoute('/books/')({
  component: ShelfPage,
});
