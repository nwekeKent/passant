import { createFileRoute } from '@tanstack/react-router';

import { NotesPage } from '@/features/notes/pages';
import { type NotesSearch } from '@/features/notes';

export const Route = createFileRoute('/notes')({
  validateSearch: ({ tag, book, from }): NotesSearch => ({
    // A tag made only of digits arrives as a number.
    ...((typeof tag === 'string' || typeof tag === 'number') && {
      tag: String(tag),
    }),
    ...(Number.isInteger(book) && { book: book as number }),
    ...(from === 'games' && { from }),
  }),
  component: Notes,
});

function Notes() {
  return <NotesPage search={Route.useSearch()} />;
}
