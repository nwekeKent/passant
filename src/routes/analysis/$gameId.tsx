import { createFileRoute } from '@tanstack/react-router';

import { GamePage } from '@/features/analysis/pages';
import { parseMoveSearch } from '@/hooks';

export const Route = createFileRoute('/analysis/$gameId')({
  validateSearch: parseMoveSearch,
  component: Game,
});

function Game() {
  const { gameId } = Route.useParams();
  return <GamePage gameId={Number(gameId)} search={Route.useSearch()} />;
}
