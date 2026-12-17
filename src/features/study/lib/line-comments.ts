import type { Line } from '@/lib/db';
import type { Guide } from '@/lib/openings/catalog';

/** What a guide says about a line's moves, by their place in it. */
export function commentsFor(
  line: Pick<Line, 'guide' | 'moves'>,
  guides: Guide[] | undefined,
): Record<number, string> | undefined {
  const moves = line.moves.join(' ');
  return guides
    ?.find(({ id }) => id === line.guide)
    ?.lines.find((known) => known.moves.join(' ') === moves)?.comments;
}
