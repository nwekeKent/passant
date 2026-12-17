import { createFileRoute } from '@tanstack/react-router';

import { OpeningPage, type OpeningSearch } from '@/features/study/pages';

export const Route = createFileRoute('/study/openings/$opening')({
  validateSearch: ({ as, find }): OpeningSearch => ({
    ...((as === 'white' || as === 'black') && { as }),
    ...((typeof find === 'string' || typeof find === 'number') && {
      find: String(find),
    }),
  }),
  component: Opening,
});

function Opening() {
  const { opening } = Route.useParams();
  return <OpeningPage id={opening} search={Route.useSearch()} />;
}
