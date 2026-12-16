import { useMemo, useState } from 'react';

import type { BoardShape } from '@/components/chess';

import { usePositionNotes } from '../api';
import { mergeShapes } from '../lib/shapes';

/**
 * The notes on the position on the board, with their arrows, and the arrows
 * being drawn on it now. Those go when the position changes or they're saved.
 */
export function useBoardNotes(fen: string) {
  const notes = usePositionNotes(fen);
  const [drawing, setDrawing] = useState<{
    fen: string;
    shapes: BoardShape[];
  }>();
  const shapes = useMemo(
    () =>
      notes?.reduce<BoardShape[]>((all, n) => mergeShapes(all, n.shapes), []),
    [notes],
  );
  const drawn = drawing?.fen === fen ? drawing.shapes : undefined;
  return {
    notes,
    drawn: drawn ?? [],
    clearDrawn: () => setDrawing(undefined),
    /** Spread onto the board. */
    board: {
      shapes,
      drawn,
      onDraw: (next: BoardShape[]) => setDrawing({ fen, shapes: next }),
    },
  };
}
