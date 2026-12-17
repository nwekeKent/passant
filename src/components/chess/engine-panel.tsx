import { useId, useMemo } from 'react';

import { Card, CardBody, CardHeader } from '@/components/ui/card';
import type { GameEnd } from '@/lib/chess/position';
import { fromFen, plyOf } from '@/lib/chess/position';
import { formatScore } from '@/lib/engine/score';
import { resolvePv, type EngineLine, type PvMove } from '@/lib/engine/uci';

import { MoveToken } from './move-token';

type EnginePanelProps = {
  fen: string;
  lines: EngineLine[];
  source: 'local' | 'cloud';
  threads?: number;
  end?: GameEnd;
  error?: string;
  /** How many of the best moves are drawn on the board. */
  arrows: number;
  onArrowsChange: (arrows: number) => void;
  /** Show a position from a line without adding it to the game. */
  onPreview: (move: PvMove) => void;
};

const ARROWS = [0, 1, 2, 3, 4, 5];

const END_TEXT: Record<GameEnd, string> = {
  checkmate: 'Checkmate. The game is over.',
  stalemate: 'Stalemate. The game is a draw.',
  insufficient: 'Neither side can mate. The game is a draw.',
};

/** Evaluation, depth and best lines. Render it only while the engine is on. */
export function EnginePanel({
  fen,
  lines,
  source,
  threads,
  end,
  error,
  arrows,
  onArrowsChange,
  onPreview,
}: EnginePanelProps) {
  const id = useId();
  const best = lines[0];
  const where =
    source === 'cloud'
      ? 'cloud'
      : threads && `${threads} ${threads === 1 ? 'thread' : 'threads'}`;

  return (
    <Card>
      <CardHeader
        title="Engine"
        className="py-2"
        meta={
          <div className="flex items-center gap-3">
            {best && (
              <span className="font-mono text-data">
                depth {best.depth} · {where}
              </span>
            )}
            <label htmlFor={id}>Arrows</label>
            <select
              id={id}
              value={arrows}
              onChange={({ target }) => onArrowsChange(Number(target.value))}
              className="h-7 rounded-sm border border-line-strong bg-card px-1 font-mono text-data text-foreground"
            >
              {ARROWS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </div>
        }
      />
      <CardBody className="flex min-h-[84px] flex-col gap-1.5 px-3 py-2">
        {end ? (
          <p className="text-dim">{END_TEXT[end]}</p>
        ) : error ? (
          <p className="text-error">
            {error}. Turn it off and on to try again.
          </p>
        ) : best ? (
          lines.map((line) => (
            <Line key={line.rank} fen={fen} line={line} onPreview={onPreview} />
          ))
        ) : (
          <p className="text-dim">Starting the engine…</p>
        )}
      </CardBody>
    </Card>
  );
}

function Line({
  fen,
  line,
  onPreview,
}: {
  fen: string;
  line: EngineLine;
  onPreview: (move: PvMove) => void;
}) {
  const moves = useMemo(() => resolvePv(fen, line.pv, 8), [fen, line.pv]);
  const startPly = plyOf(fromFen(fen));
  return (
    <div className="flex items-baseline gap-2">
      <span className="w-14 shrink-0 text-right font-mono text-data font-semibold">
        {formatScore(line.score)}
      </span>
      <div className="h-[22px] min-w-0 overflow-hidden">
        {moves.map((move, i) => {
          const ply = startPly + i + 1;
          const white = ply % 2 === 1;
          return (
            <MoveToken
              key={i}
              state="played"
              san={move.san}
              number={
                white || i === 0
                  ? `${Math.ceil(ply / 2)}${white ? '.' : '…'}`
                  : undefined
              }
              className="text-data font-medium"
              onClick={() => onPreview(move)}
            />
          );
        })}
      </div>
    </div>
  );
}
