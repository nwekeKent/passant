import { useEffect, useMemo, useRef, useState } from 'react';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';

import './board-theme.css';

import { useMediaQuery } from '@/hooks/use-media-query';
import { describePosition } from '@/lib/chess/describe';
import { fromFen, legalDests } from '@/lib/chess/position';
import { cn } from '@/lib/utils';

import { PromotionPicker, type PromotionPiece } from './promotion-picker';

export type BoardProps = {
  fen: string;
  orientation?: 'white' | 'black';
  /** The move that led here, as UCI. Its squares are marked. */
  lastMove?: string;
  /** Arrows and circles drawn on the board. */
  shapes?: DrawShape[];
  /** Let the side to move play a move. Only legal moves are possible. */
  movable?: boolean;
  onMove?: (uci: string) => void;
  /** Mark the last move as a mistake or a hint instead. */
  highlight?: 'mistake' | 'hint';
  coordinates?: boolean;
  /** Name for screen readers, before the description of the position. */
  label?: string;
  className?: string;
};

export function Board({
  fen,
  orientation = 'white',
  lastMove,
  shapes,
  movable = false,
  onMove,
  highlight,
  coordinates = true,
  label = 'Board',
  className,
}: BoardProps) {
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [promotion, setPromotion] = useState<{ uci: string; fen: string }>();

  const pos = useMemo(() => fromFen(fen), [fen]);

  const config = useMemo<Config>(() => {
    const squares = lastMove
      ? [lastMove.slice(0, 2) as Key, lastMove.slice(2, 4) as Key]
      : undefined;
    return {
      fen,
      orientation,
      turnColor: pos.turn,
      check: pos.isCheck(),
      coordinates,
      lastMove: highlight ? undefined : squares,
      highlight: {
        lastMove: true,
        check: true,
        custom: new Map(
          highlight && squares ? squares.map((s) => [s, highlight]) : [],
        ),
      },
      animation: { enabled: !reducedMotion, duration: 200 },
      viewOnly: !movable,
      movable: {
        free: false,
        color: movable ? pos.turn : undefined,
        dests: movable ? legalDests(pos) : new Map(),
      },
      premovable: { enabled: false },
      draggable: { enabled: movable },
      selectable: { enabled: movable },
      drawable: { enabled: false, autoShapes: shapes ?? [] },
    };
  }, [
    fen,
    pos,
    orientation,
    lastMove,
    highlight,
    coordinates,
    movable,
    reducedMotion,
    shapes,
  ]);

  // Chessground keeps the first handler it's given, so it goes through a ref.
  const handleMove = useRef<(from: Key, to: Key) => void>(null);
  useEffect(() => {
    handleMove.current = (from, to) => {
      const isPawn = fromFenPiece(fen, from) === 'pawn';
      if (isPawn && /[18]$/.test(to)) setPromotion({ uci: from + to, fen });
      else {
        onMove?.(from + to);
        // If the parent refuses the move, the piece goes back.
        api.current?.set(config);
      }
    };
  });

  // `viewOnly` decides which listeners chessground binds, only at creation.
  useEffect(() => {
    if (!element.current) return;
    const ground = Chessground(element.current, {
      viewOnly: !movable,
      coordinates,
      events: {},
      movable: {
        events: { after: (from, to) => handleMove.current?.(from, to) },
      },
    });
    api.current = ground;
    return () => {
      ground.destroy();
      api.current = null;
    };
  }, [movable, coordinates]);

  useEffect(() => {
    api.current?.set(config);
  }, [config]);

  const pending = promotion?.fen === fen ? promotion : undefined;
  const finishPromotion = (piece?: PromotionPiece) => {
    setPromotion(undefined);
    if (pending && piece) onMove?.(pending.uci + piece);
    api.current?.set(config);
  };

  return (
    <div
      className={cn(
        'relative aspect-square w-full',
        coordinates && 'mb-4 ml-4 w-[calc(100%-1rem)]',
        className,
      )}
    >
      <div
        role="img"
        aria-label={`${label}. ${describePosition(fen)}`}
        className="passant-board absolute inset-0 rounded-board shadow-board"
      >
        <div ref={element} />
      </div>
      {pending && (
        <PromotionPicker
          color={pos.turn}
          onPick={finishPromotion}
          onCancel={() => finishPromotion()}
        />
      )}
    </div>
  );
}

function fromFenPiece(fen: string, square: string) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return fromFen(fen).board.getRole(rank * 8 + file);
}
