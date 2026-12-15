import { fromFen, toFen, type Pos } from './position';

/**
 * The key notes, cards and game indexes use for a position: the FEN without
 * its move counters. The en passant square is kept only when a capture is
 * actually legal, so two move orders into the same position share a key.
 */
export function positionKey(position: Pos | string): string {
  const pos = typeof position === 'string' ? fromFen(position) : position;
  return toFen(pos).split(' ').slice(0, 4).join(' ');
}
