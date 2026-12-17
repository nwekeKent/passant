import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ClipboardTextIcon } from '@phosphor-icons/react';

import { PageHeader } from '@/components/layouts/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePlayers } from '@/features/games';
import {
  countLabel,
  gameListMeta,
  gameTitle,
  moveCount,
} from '@/lib/chess/game-info';
import { treeOf, type Game } from '@/lib/db';
import { cn } from '@/lib/utils';

import { useGameCounts, useGames } from '../api';

/** What the list shows, as kept in the URL. */
export type GameListSearch = {
  /** A `Player.id`. */
  player?: string;
  from?: 'pasted';
};

const PAGE = 50;

const actions = (
  <div className="flex flex-wrap gap-2">
    <Link to="/analysis/explorer" className={buttonVariants()}>
      Explore openings
    </Link>
    <Link to="/analysis/new" className={buttonVariants()}>
      Paste a PGN
    </Link>
    <Link
      to="/analysis/import"
      className={buttonVariants({ variant: 'primary' })}
    >
      Import from Lichess
    </Link>
  </div>
);

export function GameListPage({ search }: { search: GameListSearch }) {
  const counts = useGameCounts();
  return (
    <>
      <PageHeader title="Analysis" actions={!!counts?.all && actions} />
      <div className="p-6 desk:p-7">
        {counts?.all === 0 && (
          <Card variant="dashed" className="max-w-2xl px-6 py-8">
            <ClipboardTextIcon size={22} className="text-primary" aria-hidden />
            <h2 className="mt-3 font-serif text-[18px] font-semibold">
              No games yet
            </h2>
            <p className="mt-1 mb-5 text-dim">
              Import games from Lichess, yours or an opponent's, or paste a PGN.
              Step through them, add your own variations, and turn the engine on
              when you want it.
            </p>
            {actions}
          </Card>
        )}
        {!!counts?.all && (
          <div className="flex max-w-3xl flex-col gap-4">
            <Filters counts={counts} search={search} />
            {/* A new filter starts from the first page again. */}
            <Games key={`${search.player} ${search.from}`} search={search} />
          </div>
        )}
      </div>
    </>
  );
}

function Filters({
  counts,
  search,
}: {
  counts: { all: number; pasted: number };
  search: GameListSearch;
}) {
  const players = usePlayers();
  const opponent = players?.find(
    ({ id, isMe, games }) => id === search.player && !isMe && games > 0,
  );
  if (!players?.length) return null;
  const filters: { label: string; count: number; to: GameListSearch }[] = [
    { label: 'All', count: counts.all, to: {} },
    ...players.map(({ id, name, games }) => ({
      label: name,
      count: games,
      to: { player: id },
    })),
    ...(counts.pasted
      ? [
          {
            label: 'Pasted',
            count: counts.pasted,
            to: { from: 'pasted' },
          } as const,
        ]
      : []),
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <nav aria-label="Show games">
        <ul className="flex flex-wrap gap-2">
          {filters.map(({ label, count, to }) => {
            const active =
              to.player === search.player && to.from === search.from;
            return (
              <li key={to.player ?? to.from ?? ''}>
                <Link
                  to="/analysis"
                  search={to}
                  activeOptions={{ exact: true }}
                  aria-current={active ? 'true' : undefined}
                  className={buttonVariants({
                    size: 'sm',
                    variant: active ? 'secondary' : 'ghost',
                    className: cn(active && 'bg-selection'),
                  })}
                >
                  {label}
                  <span className="font-mono text-data text-muted-foreground">
                    {count.toLocaleString('en')}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {opponent && (
        <Link
          to="/analysis/prepare/$player"
          params={{ player: opponent.name }}
          className={buttonVariants({ size: 'sm', className: 'sm:ml-auto' })}
        >
          Prepare for {opponent.name}
        </Link>
      )}
    </div>
  );
}

function Games({ search }: { search: GameListSearch }) {
  const [limit, setLimit] = useState(PAGE);
  const found = useGames(
    { player: search.player, pasted: search.from === 'pasted' },
    limit,
  );
  // Keeps the list in place while the next ones load.
  const [shown, setShown] = useState(found);
  if (found && found !== shown) setShown(found);
  if (!shown) return null;
  const { games, total } = shown;
  if (total === 0) {
    return (
      <p className="text-dim">
        No games here.{' '}
        <Link to="/analysis" className="text-primary underline">
          Show all games
        </Link>
      </p>
    );
  }
  return (
    <>
      <Card className="overflow-hidden">
        <ul className="divide-y divide-line-soft">
          {games.map((game) => (
            <GameRow key={game.id} game={game} />
          ))}
        </ul>
      </Card>
      <div className="flex flex-wrap items-center gap-4">
        <p role="status" className="text-meta text-muted-foreground">
          Showing {games.length} of {total.toLocaleString('en')}
        </p>
        {games.length < total && (
          <Button size="sm" onClick={() => setLimit(limit + PAGE)}>
            Show more
          </Button>
        )}
      </div>
    </>
  );
}

function GameRow({ game }: { game: Game }) {
  return (
    <li>
      <Link
        to="/analysis/$gameId"
        params={{ gameId: String(game.id) }}
        className="flex min-h-11 flex-wrap items-baseline gap-x-4 px-4 py-3 -outline-offset-2 hover:bg-raised"
      >
        <span className="font-semibold">{gameTitle(game.headers)}</span>
        <span className="text-meta text-muted-foreground">
          {gameListMeta(game)}
        </span>
        {game.review?.finishedAt && (
          <span className="text-meta text-ok">✓ Reviewed</span>
        )}
        <span className="ml-auto font-mono text-data text-muted-foreground">
          {game.moves
            ? countLabel(game.moves.split(' ').length)
            : moveCount(treeOf(game))}
        </span>
      </Link>
    </li>
  );
}
