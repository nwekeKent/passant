import { Link } from '@tanstack/react-router';
import { ClipboardTextIcon } from '@phosphor-icons/react';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { treeOf } from '@/lib/db';

import { useGames } from '../api';
import { gameMeta, gameTitle, moveCount } from '@/lib/chess/game-info';

const pasteLink = (
  <Link to="/analysis/new" className={buttonVariants({ variant: 'primary' })}>
    Paste a PGN
  </Link>
);

export function GameListPage() {
  const games = useGames();
  const empty = games?.length === 0;
  return (
    <>
      <PageHeader title="Analysis" actions={!empty && pasteLink} />
      <div className="p-6 desk:p-7">
        {empty && (
          <Card variant="dashed" className="max-w-2xl px-6 py-8">
            <ClipboardTextIcon size={22} className="text-primary" aria-hidden />
            <h2 className="mt-3 font-serif text-[18px] font-semibold">
              No games yet
            </h2>
            <p className="mt-1 mb-5 text-dim">
              Paste a PGN to step through it, add your own variations, and turn
              the engine on when you want it.
            </p>
            {pasteLink}
          </Card>
        )}
        {games && !empty && (
          <Card className="max-w-3xl overflow-hidden">
            <ul className="divide-y divide-line-soft">
              {games.map((game) => (
                <li key={game.id}>
                  <Link
                    to="/analysis/$gameId"
                    params={{ gameId: String(game.id) }}
                    className="flex min-h-11 flex-wrap items-baseline gap-x-4 px-4 py-3 -outline-offset-2 hover:bg-raised"
                  >
                    <span className="font-semibold">
                      {gameTitle(game.headers)}
                    </span>
                    <span className="text-meta text-muted-foreground">
                      {gameMeta(game.headers)}
                    </span>
                    <span className="ml-auto font-mono text-data text-muted-foreground">
                      {moveCount(treeOf(game))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
