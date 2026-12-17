import { createFileRoute } from '@tanstack/react-router';

import { LinePage, type LinePageSearch } from '@/features/study/pages';
import { parseMoveSearch } from '@/hooks';

export const Route = createFileRoute('/study/lines/$lineId')({
  validateSearch: (search): LinePageSearch => ({
    ...parseMoveSearch(search),
    ...(search.play === true && { play: true as const }),
  }),
  component: Line,
});

function Line() {
  const { lineId } = Route.useParams();
  return <LinePage id={Number(lineId)} search={Route.useSearch()} />;
}
