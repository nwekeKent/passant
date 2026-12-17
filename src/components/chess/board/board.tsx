import { useEffect, useMemo, useRef, useState } from 'react';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type {
  DrawBrush,
  DrawBrushes,
  DrawShape,
} from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';

import './board-theme.css';

import { useMediaQuery } from '@/hooks/use-media-query';
import { describePosition } from '@/lib/chess/describe';
import { fromFen, legalDests } from '@/lib/chess/position';
import type { MoveLabel } from '@/lib/review/classify';
import { cn } from '@/lib/utils';
import { useSettingsStore } from '@/store/settings-store';

import { MoveBadge } from '../move-badge';
import { PromotionPicker, type PromotionPiece } from './promotion-picker';

/** An arrow, or a circle when there's no `dest`. */
export type BoardShape = {
  orig: string;
  dest?: string;
  brush: string;
  /** A number on the arrow. */
  label?: { text: string };
};

// The engine's arrows, by how good the move is, and the one for a move that
// went wrong. Tokens, never colours.
const BRUSHES = Object.fromEntries(
  [
    ['engine1', 'var(--engine-arrow)', 0.85, 14],
    ['engine2', 'var(--engine-arrow)', 0.65, 10],
    ['engine3', 'var(--engine-arrow)', 0.5, 7],
    ['mistake', 'var(--mark-blunder)', 1, 13],
  ].map(([key, color, opacity, lineWidth]) => [
    key,
    { key, color, opacity, lineWidth },
  ]),
) as Record<string, DrawBrush> as unknown as DrawBrushes;

export type BoardProps = {
  fen: string;
  orientation?: 'white' | 'black';
  /** The move that led here, as UCI. Its squares are marked. */
  lastMove?: string;
  /** Arrows and circles that can't be changed here. */
  shapes?: BoardShape[];
  /** The user's own, drawn by dragging with the right mouse button. */
  drawn?: BoardShape[];
  onDraw?: (shapes: BoardShape[]) => void;
  /** Let the side to move play a move. Only legal moves are possible. */
  movable?: boolean;
  onMove?: (uci: string) => void;
  /** Mark the last move as a mistake or a hint instead. */
  highlight?: 'mistake' | 'hint';
  /** What a review thought of the last move: a sign on its square. */
  badge?: MoveLabel;
  /** Unless given, as in Settings. */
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
  drawn,
  onDraw,
  movable = false,
  onMove,
  highlight,
  badge,
  coordinates: shown,
  label = 'Board',
  className,
}: BoardProps) {
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api>(null);
  const preferred = useSettingsStore((s) => s.coordinates);
  const coordinates = shown ?? preferred;
  const animation = useSettingsStore((s) => s.animation);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [promotion, setPromotion] = useState<{ uci: string; fen: string }>();

  const canDraw = !!onDraw;
  const handleDraw = useRef(onDraw);
  useEffect(() => {
    handleDraw.current = onDraw;
  });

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
      animation: { enabled: animation && !reducedMotion, duration: 200 },
      viewOnly: !movable,
      movable: {
        free: false,
        color: movable ? pos.turn : undefined,
        dests: movable ? legalDests(pos) : new Map(),
      },
      premovable: { enabled: false },
      draggable: { enabled: movable },
      selectable: { enabled: movable },
      drawable: {
        enabled: canDraw,
        autoShapes: (shapes ?? []) as DrawShape[],
        shapes: [...(drawn ?? [])] as DrawShape[],
      },
    };
  }, [
    fen,
    pos,
    orientation,
    lastMove,
    highlight,
    coordinates,
    movable,
    animation,
    reducedMotion,
    shapes,
    drawn,
    canDraw,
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

  // What a new chessground starts from: the position on screen, so replacing
  // it doesn't send the pieces flying in from the start of a game.
  const onScreen = useRef<Pick<Config, 'fen' | 'orientation'>>({
    fen,
    orientation,
  });

  // `viewOnly` and `drawable` decide which listeners chessground binds, only
  // at creation.
  useEffect(() => {
    if (!element.current) return;
    const ground = Chessground(element.current, {
      ...onScreen.current,
      viewOnly: !movable,
      coordinates,
      events: {},
      movable: {
        events: { after: (from, to) => handleMove.current?.(from, to) },
      },
      drawable: {
        enabled: canDraw,
        // Added to chessground's own, not instead of them.
        brushes: BRUSHES,
        onChange: (next) =>
          handleDraw.current?.(
            next.map(({ orig, dest, brush }) => ({
              orig,
              ...(dest && { dest }),
              brush: brush ?? 'green',
            })),
          ),
      },
    });
    api.current = ground;
    return () => {
      ground.destroy();
      api.current = null;
    };
  }, [movable, coordinates, canDraw]);

  useEffect(() => {
    api.current?.set(config);
    onScreen.current = { fen: config.fen, orientation: config.orientation };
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
        aria-label={`${label}${badge ? `, ${badge}` : ''}. ${describePosition(fen)}`}
        className="passant-board absolute inset-0 rounded-board shadow-board"
      >
        <div ref={element} />
      </div>
      {badge && lastMove && (
        <span
          // A new one for each move, so it appears again.
          key={fen}
          className={cn(
            'pointer-events-none absolute z-10 flex rounded-full ring-2 ring-background',
            animation &&
              'fill-mode-backwards motion-safe:animate-in motion-safe:delay-150 motion-safe:duration-150 motion-safe:zoom-in-50 motion-safe:fade-in',
          )}
          style={badgePlace(lastMove.slice(2, 4), orientation)}
        >
          <MoveBadge label={badge} className="w-full" />
        </span>
      )}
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

// Percent of the board. A square is 12.5.
const BADGE = 5.5;

/** On the top right corner of a square, but never over the board's edge. */
function badgePlace(square: string, orientation: 'white' | 'black') {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const [column, row] =
    orientation === 'white' ? [file, 7 - rank] : [7 - file, rank];
  return {
    width: `${BADGE}%`,
    left: `${Math.min((column + 1) * 12.5 - BADGE * 0.65, 100 - BADGE)}%`,
    top: `${Math.max(row * 12.5 - BADGE * 0.35, 0)}%`,
  };
}

function fromFenPiece(fen: string, square: string) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return fromFen(fen).board.getRole(rank * 8 + file);
}
