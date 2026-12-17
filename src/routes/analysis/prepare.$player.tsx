import { createFileRoute } from '@tanstack/react-router';

import { PreparePage, type PrepareSearch } from '@/features/games/pages';
import { parseLineSearch } from '@/hooks';
import { SPEEDS } from '@/lib/db';

export const Route = createFileRoute('/analysis/prepare/$player')({
  validateSearch: (search): PrepareSearch => {
    const speed = SPEEDS.find((known) => known === search.speed);
    const { as, months } = search;
    return {
      ...parseLineSearch(search),
      ...(as === 'black' && { as }),
      ...(speed && { speed }),
      ...(Number.isInteger(months) &&
        (months as number) > 0 && { months: months as number }),
    };
  },
  component: Prepare,
});

function Prepare() {
  return (
    <PreparePage name={Route.useParams().player} search={Route.useSearch()} />
  );
}
