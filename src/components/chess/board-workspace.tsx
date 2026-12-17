import { useMemo, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { useBoardKeys } from '@/hooks/use-board-keys';
import { useEngine } from '@/hooks/use-engine';
import type { MoveTreeState } from '@/hooks/use-move-tree';
import {
  backToMainLine,
  endOfMainLine,
  enterVariation,
  getNode,
  leaveVariation,
  moveLabel,
  nextMove,
  previousMove,
  type MoveNode,
  type NodeId,
} from '@/lib/chess/move-tree';
import { engineArrows } from '@/lib/engine/arrows';
import type { EngineLine, PvMove } from '@/lib/engine/uci';
import type { MoveLabel } from '@/lib/review/classify';
import { cn } from '@/lib/utils';
import { useSettingsStore } from '@/store/settings-store';

import { Board, type BoardProps, type BoardShape } from './board';
import { BoardControls } from './board-controls';
import { BoardLayout } from './board-layout';
import { EnginePanel } from './engine-panel';
import { EVAL_BAR_WIDTH, EvalBar } from './eval-bar';
import { MoveInput } from './move-input';
import { MoveList } from './move-list';
import type { MoveMark } from './move-token';
import { VariationPath } from './variation-path';

/** Something else on the board for a moment, not part of the moves. */
export type Peek = Pick<
  BoardProps,
  'fen' | 'lastMove' | 'highlight' | 'shapes'
>;

type BoardWorkspaceProps = MoveTreeState & {
  engineOn: boolean;
  /** Extra context on the main line, e.g. "page 87". */
  meta?: string;
  /** One column, for use beside a book. */
  stacked?: boolean;
  /** Which side is at the bottom to begin with. */
  startFrom?: 'white' | 'black';
  /** Arrows from notes on this position. */
  shapes?: BoardShape[];
  /** Arrows being drawn on this position. */
  drawn?: BoardShape[];
  onDraw?: (shapes: BoardShape[]) => void;
  peek?: Peek;
  /** What a review thought of moves, by node id. */
  marks?: ReadonlyMap<string, MoveMark>;
  /** What a review thought of the current move. */
  badge?: MoveLabel;
  /** The move being guessed, after the last one in `tree`. */
  hidden?: Pick<MoveNode, 'ply'>;
  /** Right under the board's controls. */
  prompt?: ReactNode;
  /** A panel above the engine and moves. */
  before?: ReactNode;
  /** More panels under the moves. */
  children?: ReactNode;
};

/** The engine's arrows go underneath, so your own are never covered. */
function useShapes(
  fen: string,
  lines: EngineLine[],
  arrows: number,
  shapes: BoardShape[] | undefined,
): BoardShape[] {
  return useMemo(
    () => [...engineArrows(fen, lines, arrows), ...(shapes ?? [])],
    [fen, lines, arrows, shapes],
  );
}

/** Board, engine and moves for stepping through a move tree. */
export function BoardWorkspace({
  tree,
  currentId,
  goTo,
  playMove,
  deleteMove,
  engineOn,
  meta,
  stacked = false,
  startFrom = 'white',
  shapes,
  drawn,
  onDraw,
  peek,
  marks,
  badge,
  hidden,
  prompt,
  before,
  children,
}: BoardWorkspaceProps) {
  const [orientation, setOrientation] = useState(startFrom);
  const [shown, setShown] = useState<{ move: PvMove; fen: string }>();

  const current = getNode(tree, currentId);
  const fen = current?.fenAfter ?? tree.startFen;
  const engine = useEngine(fen, engineOn);
  const { lines } = engine;
  const score = lines[0]?.score;
  const coordinates = useSettingsStore((s) => s.coordinates);
  const arrows = useSettingsStore((s) => s.engineArrows);
  const shownLines = useSettingsStore((s) => s.engineLines);
  const setSettings = useSettingsStore((s) => s.set);
  const allShapes = useShapes(fen, lines, arrows, shapes);
  // A preview belongs to the position it was opened from.
  const preview = engineOn && shown?.fen === fen ? shown.move : undefined;

  // Stepping replaces the history entry, so Back doesn't undo it ply by ply.
  const step = (id: NodeId) => {
    setShown(undefined);
    goTo(id, { replace: true });
  };
  const handlers = {
    onPrevious: () => step(previousMove(tree, currentId)),
    onNext: () => step(nextMove(tree, currentId)),
    onEnterVariation: () => step(enterVariation(tree, currentId)),
    onLeaveVariation: () => step(leaveVariation(tree, currentId)),
    onStart: () => step(null),
    onEnd: () => step(endOfMainLine(tree)),
  };
  useBoardKeys(handlers);

  const boardRow = (
    <>
      {engineOn && (
        <EvalBar
          score={score}
          direction="horizontal"
          className="mb-3 sm:hidden"
        />
      )}
      <div
        className={cn(
          'flex gap-2',
          // Leaves room for the book beneath it.
          stacked && 'max-lg:mx-auto max-lg:w-full max-lg:max-w-[36dvh]',
        )}
      >
        {engineOn && (
          <EvalBar
            score={score}
            orientation={orientation}
            className={cn('hidden shrink-0 sm:flex', coordinates && 'mb-4')}
          />
        )}
        <Board
          fen={preview?.fenAfter ?? fen}
          lastMove={preview?.uci ?? current?.uci}
          highlight={preview && 'hint'}
          badge={preview || peek ? undefined : badge}
          orientation={orientation}
          movable={!preview && !peek}
          shapes={preview ? undefined : allShapes}
          drawn={preview || peek ? undefined : drawn}
          onDraw={preview ? undefined : onDraw}
          onMove={(uci) => playMove({ uci })}
          label={current ? `After ${moveLabel(current)}` : 'Start'}
          {...peek}
        />
      </div>
    </>
  );

  const previewing = preview && (
    <div className="flex items-center gap-3 rounded-md border border-info/30 bg-info/10 px-3 py-2">
      <p>
        Previewing the engine's line up to{' '}
        <span className="font-mono font-semibold">{preview.san}</span>
      </p>
      <Button size="sm" className="ml-auto" onClick={() => setShown(undefined)}>
        Back to the game
      </Button>
    </div>
  );

  const path = (
    <div className={cn(stacked && 'max-lg:order-2')}>
      <VariationPath
        tree={tree}
        currentId={currentId}
        meta={meta}
        onBackToMainLine={() => goTo(backToMainLine(tree, currentId))}
      />
    </div>
  );

  const controls = (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-6 gap-y-3',
        // A question about the position comes before the controls where
        // only the top of this column shows.
        stacked && 'max-lg:order-1',
      )}
    >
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
      {!stacked && path}
      <MoveInput
        onMove={(move) => {
          const error = playMove({ san: move });
          return error && playMove({ uci: move }) ? error : undefined;
        }}
      />
    </div>
  );

  const panels = (
    <>
      {before}
      {engineOn && (
        <EnginePanel
          fen={fen}
          {...engine}
          lines={lines.slice(0, shownLines)}
          arrows={arrows}
          onArrowsChange={(engineArrows) => setSettings({ engineArrows })}
          onPreview={(move) => setShown({ move, fen })}
        />
      )}
      <Card
        className={cn(
          'flex flex-col',
          !stacked && 'lg:min-h-[220px] lg:grow lg:basis-0',
        )}
      >
        <CardHeader title="Moves" />
        <MoveList
          tree={tree}
          currentId={currentId}
          onSelect={(id) => goTo(id)}
          onDelete={deleteMove}
          hidden={hidden}
          marks={marks}
          className={cn(
            'max-h-[min(440px,50dvh)] px-1.5 py-2',
            !stacked && 'lg:max-h-none lg:min-h-0 lg:grow lg:basis-0',
          )}
        />
      </Card>
      {children}
    </>
  );

  if (!stacked) {
    return (
      <BoardLayout
        board={boardRow}
        beside={engineOn ? EVAL_BAR_WIDTH + 8 : 0}
        controls={
          <>
            {previewing}
            {controls}
            {prompt}
          </>
        }
      >
        {panels}
      </BoardLayout>
    );
  }
  return (
    <div className="grid gap-[22px]">
      <div className="flex min-w-0 flex-col gap-3">
        <div>{boardRow}</div>
        {previewing}
        {controls}
        {prompt}
        {path}
      </div>
      <div className="flex min-w-0 flex-col gap-[18px]">{panels}</div>
    </div>
  );
}
