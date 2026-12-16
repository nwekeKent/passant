import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import type { MoveSearch } from '@/hooks';

import { useGame } from '../api';
import { GameBoard } from '../components/game-board';

export function GamePage({
  gameId,
  search,
}: {
  gameId: number;
  search: MoveSearch;
}) {
  const game = useGame(gameId);
  if (game === undefined) return null;
  if (game === null) {
    return (
      <>
        <PageHeader title="Game not found" />
        <div className="p-6 desk:p-7">
          <p className="mb-4 text-dim">
            There's no such game on this device. It may have been saved in
            another browser.
          </p>
          <Link
            to="/analysis"
            className={buttonVariants({ variant: 'primary' })}
          >
            See your games
          </Link>
        </div>
      </>
    );
  }
  return <GameBoard key={game.id} game={game} search={search} />;
}
