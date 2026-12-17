import { useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowSquareOutIcon, ChartLineIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { usePlayers } from '@/features/games';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { PractiseLine } from '@/features/study';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { getNode } from '@/lib/chess/move-tree';
import { treeOf, type Game } from '@/lib/db';
import type { Side } from '@/lib/review/classify';
import { startGameReview, useGameReviewStore } from '@/store/game-review-store';

import { useCheckMistakes, useSaveTree } from '../api';
import { playerSide, yourSide } from '../lib/player-side';
import { mistakesOf, readReview } from '../lib/read-review';
import { Explorer, ExplorerToggle } from './explorer';
import { RetryMistakes } from './retry-mistakes';
import { ReviewPanel, ReviewProgress } from './review-panel';
import { gameMeta, gameTitle, lichessUrl } from '@/lib/chess/game-info';

type GameBoardProps = { game: Game; search: MoveSearch };

export function GameBoard(props: GameBoardProps) {
  const players = usePlayers();
  // The board is set up once, so it waits to know whose side to show.
  if (!players) return null;
  return (
    <Loaded
      {...props}
      startFrom={playerSide(props.game, players)}
      you={yourSide(props.game, players)}
    />
  );
}

function Loaded({
  game,
  search,
  startFrom,
  you,
}: GameBoardProps & { startFrom: Side; you?: Side }) {
  const navigate = useNavigate();
  const saveTree = useSaveTree(game.id);
  const [engineOn, setEngineOn] = useState(false);
  const [exploring, setExploring] = useState(false);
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

  const { review } = game;
  const read = useMemo(
    () => (review?.finishedAt ? readReview(moves.tree, review) : undefined),
    [moves.tree, review],
  );
  const reviewing = useGameReviewStore((s) => s.current);
  const [retrying, setRetrying] = useState<Side>();
  const check = useCheckMistakes(game.id);
  function retry(side: Side) {
    const unchecked = mistakesOf(read!, side)
      .map(({ index }) => index)
      .filter((index) => !review!.positions[index].checked);
    if (review!.source !== 'lichess' || !unchecked.length) {
      setRetrying(side);
      return;
    }
    // If it fails, Lichess's own choice is still there to find.
    check.mutate(unchecked, { onSettled: () => setRetrying(side) });
  }

  if (read && retrying) {
    return (
      <>
        <PageHeader
          title="Retry the mistakes"
          breadcrumb={gameTitle(game.headers)}
        />
        <RetryMistakes
          gameId={game.id}
          mistakes={mistakesOf(read, retrying)}
          onClose={() => setRetrying(undefined)}
        />
      </>
    );
  }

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
            {!review && reviewing?.gameId !== game.id && (
              <Button
                disabled={reviewing?.state === 'running'}
                onClick={() => void startGameReview(game.id)}
              >
                <ChartLineIcon aria-hidden />
                {reviewing?.state === 'running'
                  ? 'Reviewing another game…'
                  : 'Review game'}
              </Button>
            )}
            <ExplorerToggle on={exploring} onChange={setExploring} />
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
        marks={read?.marks}
        badge={
          read?.moves.find(({ node }) => node.id === moves.currentId)?.label
        }
        before={
          <>
            {exploring && <Explorer {...moves} side={you ?? startFrom} />}
            {read ? (
              <ReviewPanel
                read={read}
                headers={game.headers}
                currentId={moves.currentId}
                you={you}
                onSelect={(id) => moves.goTo(id, { replace: true })}
                checking={check.isPending}
                onRetry={retry}
              />
            ) : (
              <ReviewProgress game={game} />
            )}
          </>
        }
      >
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
        <PractiseLine {...moves} side={you ?? startFrom} />
      </BoardWorkspace>
    </>
  );
}
