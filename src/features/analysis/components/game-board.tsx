import { useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowSquareOutIcon, CpuIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import {
  Board,
  BoardControls,
  EnginePanel,
  EvalBar,
  MoveInput,
  MoveList,
  VariationPath,
} from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { useBoardKeys, useEngine } from '@/hooks';
import { describeMove } from '@/lib/chess/describe';
import {
  addMove,
  backToMainLine,
  endOfMainLine,
  enterVariation,
  getNode,
  leaveVariation,
  mainLine,
  moveLabel,
  nextMove,
  previousMove,
  removeNode,
  variationRoots,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { treeOf, type Game } from '@/lib/db';
import type { PvMove } from '@/lib/engine/uci';
import { announce } from '@/store/announcer-store';

import { useSaveTree } from '../api';
import { gameMeta, gameTitle, lichessUrl } from '../lib/game-info';
import type { GameSearch } from '../pages/game-page';
import { PositionNotes } from './position-notes';

/** Which move the URL points at. Anything unknown means the start. */
function findCurrent(tree: MoveTree, { node, ply }: GameSearch): NodeId {
  if (node) return getNode(tree, node)?.id ?? null;
  if (ply) return mainLine(tree).find((n) => n.ply === ply)?.id ?? null;
  return null;
}

/** The URL for a move: its ply on the main line, its id in a variation. */
function searchFor(tree: MoveTree, id: NodeId): GameSearch {
  const node = getNode(tree, id);
  if (!node) return {};
  return variationRoots(tree, id).length > 0
    ? { node: node.id }
    : { ply: node.ply };
}

export function GameBoard({
  game,
  search,
}: {
  game: Game;
  search: GameSearch;
}) {
  const navigate = useNavigate();
  const saveTree = useSaveTree(game.id);
  // The screen owns the tree while it's open, so moves show at once.
  const [tree, setTree] = useState(() => treeOf(game));
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [engineOn, setEngineOn] = useState(false);
  const [preview, setPreview] = useState<PvMove>();

  const currentId = useMemo(() => findCurrent(tree, search), [tree, search]);
  const current = getNode(tree, currentId);
  const fen = current?.fenAfter ?? tree.startFen;
  const engine = useEngine(fen, engineOn);

  function goTo(id: NodeId, { tree: from = tree, replace = false } = {}) {
    setPreview(undefined);
    if (id === currentId) return;
    const node = getNode(from, id);
    announce(node ? describeMove(node) : 'Starting position.');
    void navigate({
      to: '/analysis/$gameId',
      params: { gameId: String(game.id) },
      search: searchFor(from, id),
      replace,
    });
  }
  // Stepping replaces the history entry, so Back doesn't undo it ply by ply.
  const step = (id: NodeId) => goTo(id, { replace: true });

  function update(next: MoveTree) {
    setTree(next);
    saveTree.mutate(next, {
      onError: () => toast("Your move couldn't be saved on this device."),
    });
  }

  function playMove(move: { uci: string } | { san: string }) {
    const result = addMove(tree, currentId, move, 'user');
    if ('error' in result) return result.error;
    if (result.added) update(result.tree);
    goTo(result.nodeId, { tree: result.tree });
    return undefined;
  }

  function deleteMove(id: string) {
    const node = getNode(tree, id);
    if (node?.source !== 'user') return;
    const next = removeNode(tree, id);
    if (!getNode(next, currentId)) {
      goTo(previousMove(tree, id), { tree: next, replace: true });
    }
    update(next);
    announce(`Deleted ${moveLabel(node)}.`);
  }

  const handlers = {
    onPrevious: () => step(previousMove(tree, currentId)),
    onNext: () => step(nextMove(tree, currentId)),
    onEnterVariation: () => step(enterVariation(tree, currentId)),
    onLeaveVariation: () => step(leaveVariation(tree, currentId)),
    onStart: () => step(null),
    onEnd: () => step(endOfMainLine(tree)),
  };
  useBoardKeys(handlers);

  const score = engine.lines[0]?.score;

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
              href={lichessUrl(game, tree, current?.ply ?? 0)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              <ArrowSquareOutIcon aria-hidden />
              Open in Lichess
              <span className="sr-only"> (new tab)</span>
            </a>
            <Button
              aria-pressed={engineOn}
              onClick={() => {
                setEngineOn(!engineOn);
                setPreview(undefined);
              }}
            >
              <CpuIcon aria-hidden />
              {engineOn ? 'Hide engine' : 'Show engine'}
            </Button>
          </>
        }
      />

      <div className="grid gap-[22px] p-4 desk:p-7 sm:p-6 lg:grid-cols-[minmax(0,548px)_minmax(360px,430px)]">
        <div className="flex min-w-0 flex-col gap-3">
          {engineOn && (
            <EvalBar
              score={score}
              direction="horizontal"
              className="sm:hidden"
            />
          )}
          <div className="flex gap-2">
            {engineOn && (
              <EvalBar
                score={score}
                orientation={orientation}
                className="mb-4 hidden shrink-0 sm:flex"
              />
            )}
            <Board
              fen={preview?.fenAfter ?? fen}
              lastMove={preview?.uci ?? current?.uci}
              highlight={preview && 'hint'}
              orientation={orientation}
              movable={!preview}
              onMove={(uci) => playMove({ uci })}
              label={current ? `After ${moveLabel(current)}` : 'Start'}
            />
          </div>

          {preview && (
            <div className="flex items-center gap-3 rounded-md border border-info/30 bg-info/10 px-3 py-2">
              <p>
                Previewing the engine's line up to{' '}
                <span className="font-mono font-semibold">{preview.san}</span>
              </p>
              <Button
                size="sm"
                className="ml-auto"
                onClick={() => setPreview(undefined)}
              >
                Back to the game
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <BoardControls
              onStart={handlers.onStart}
              onPrevious={handlers.onPrevious}
              onNext={handlers.onNext}
              onEnd={handlers.onEnd}
              onFlip={() =>
                setOrientation(orientation === 'white' ? 'black' : 'white')
              }
              atStart={currentId === null}
              atEnd={nextMove(tree, currentId) === currentId}
            />
            <MoveInput
              onMove={(move) => {
                const error = playMove({ san: move });
                return error && playMove({ uci: move }) ? error : undefined;
              }}
            />
          </div>
          <VariationPath
            tree={tree}
            currentId={currentId}
            onBackToMainLine={() => goTo(backToMainLine(tree, currentId))}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-[18px]">
          {engineOn && (
            <EnginePanel fen={fen} {...engine} onPreview={setPreview} />
          )}
          <Card>
            <CardHeader title="Moves" />
            <MoveList
              tree={tree}
              currentId={currentId}
              onSelect={goTo}
              onDelete={deleteMove}
              className="max-h-[min(440px,50dvh)] px-3.5 py-3"
            />
          </Card>
          <PositionNotes fen={fen} />
        </div>
      </div>
    </>
  );
}
