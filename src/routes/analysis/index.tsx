import { createFileRoute } from '@tanstack/react-router';

import { GameListPage, type GameListSearch } from '@/features/analysis/pages';

export const Route = createFileRoute('/analysis/')({
  validateSearch: ({ player, from }): GameListSearch => ({
    ...(typeof player === 'string' && { player }),
    ...(from === 'pasted' && { from }),
  }),
  component: Games,
});

function Games() {
  return <GameListPage search={Route.useSearch()} />;
}
