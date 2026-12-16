import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowSquareOutIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { getNode } from '@/lib/chess/move-tree';
import { treeOf, type Game } from '@/lib/db';

import { useSaveTree } from '../api';
import { gameMeta, gameTitle, lichessUrl } from '../lib/game-info';
import { PositionNotes } from './position-notes';

export function GameBoard({
  game,
  search,
}: {
  game: Game;
  search: MoveSearch;
}) {
  const navigate = useNavigate();
  const saveTree = useSaveTree(game.id);
  const [engineOn, setEngineOn] = useState(false);
  const moves = useMoveTree({
    initialTree: treeOf(game),
    search,
    onNavigate: (next, { replace }) =>
      void navigate({
        to: '/analysis/$gameId',
        params: { gameId: String(game.id) },
        search: next,
        replace,
      }),
    onSave: (tree) =>
      saveTree.mutate(tree, {
        onError: () => toast("Your move couldn't be saved on this device."),
      }),
  });
  const current = getNode(moves.tree, moves.currentId);

  return (
    <>
      <PageHeader
        title={gameTitle(game.headers)}
        breadcrumb={
          <>
            <Link to="/analysis" className="hover:underline">
              Analysis
            </Link>
            {gameMeta(game.headers) && ` · ${gameMeta(game.headers)}`}
          </>
        }
        actions={
          <>
            <a
              href={lichessUrl(game, moves.tree, current?.ply ?? 0)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              <ArrowSquareOutIcon aria-hidden />
              Open in Lichess
              <span className="sr-only"> (new tab)</span>
            </a>
            <EngineToggle on={engineOn} onChange={setEngineOn} />
          </>
        }
      />
      <BoardWorkspace {...moves} engineOn={engineOn}>
        <PositionNotes fen={current?.fenAfter ?? moves.tree.startFen} />
      </BoardWorkspace>
    </>
  );
}
