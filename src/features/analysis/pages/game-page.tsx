import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';

import { useGame } from '../api';
import { GameBoard } from '../components/game-board';

export type GameSearch = {
  /** Position on the main line. */
  ply?: number;
  /** Move inside a variation. Wins over `ply`. */
  node?: string;
};

export function GamePage({
  gameId,
  search,
}: {
  gameId: number;
  search: GameSearch;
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
