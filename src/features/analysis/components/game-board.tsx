import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowSquareOutIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { usePlayers } from '@/features/games';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { getNode } from '@/lib/chess/move-tree';
import { treeOf, type Game } from '@/lib/db';

import { useSaveTree } from '../api';
import { playerSide } from '../lib/player-side';
import { gameMeta, gameTitle, lichessUrl } from '@/lib/chess/game-info';

type GameBoardProps = { game: Game; search: MoveSearch };

export function GameBoard(props: GameBoardProps) {
  const players = usePlayers();
  // The board is set up once, so it waits to know whose side to show.
  if (!players) return null;
  return <Loaded {...props} startFrom={playerSide(props.game, players)} />;
}

function Loaded({
  game,
  search,
  startFrom,
}: GameBoardProps & { startFrom: 'white' | 'black' }) {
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
  const fen = current?.fenAfter ?? moves.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);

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
            <SavePosition
              fen={fen}
              move={current}
              source={{ gameId: game.id }}
              drawn={drawn}
              onSaved={clearDrawn}
            />
          </>
        }
      />
      <BoardWorkspace
        {...moves}
        {...board}
        engineOn={engineOn}
        startFrom={startFrom}
      >
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
      </BoardWorkspace>
    </>
  );
}
