import { createFileRoute } from '@tanstack/react-router';

import { GamePage, type GameSearch } from '@/features/analysis';

export const Route = createFileRoute('/analysis/$gameId')({
  validateSearch: ({ ply, node }: Record<string, unknown>): GameSearch => ({
    ...(Number.isInteger(ply) && { ply: ply as number }),
    ...((typeof node === 'string' || typeof node === 'number') && {
      node: String(node),
    }),
  }),
  component: Game,
});

function Game() {
  const { gameId } = Route.useParams();
  return <GamePage gameId={Number(gameId)} search={Route.useSearch()} />;
}
