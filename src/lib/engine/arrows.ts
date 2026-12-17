import { resolvePv, type EngineLine } from './uci';

export type EngineArrow = {
  orig: string;
  dest: string;
  brush: 'engine1' | 'engine2' | 'engine3';
  label: { text: string };
};

/**
 * Arrows for the best moves, numbered from 1, the best one boldest. A move
 * that isn't legal here is left out. Two promotions on the same squares share
 * one arrow.
 */
export function engineArrows(
  fen: string,
  lines: EngineLine[],
  count: number,
): EngineArrow[] {
  const arrows: EngineArrow[] = [];
  for (const line of lines.slice(0, count)) {
    const [move] = resolvePv(fen, line.pv, 1);
    if (!move) continue;
    const orig = move.uci.slice(0, 2);
    const dest = move.uci.slice(2, 4);
    if (arrows.some((a) => a.orig === orig && a.dest === dest)) continue;
    arrows.push({
      orig,
      dest,
      brush:
        line.rank === 1 ? 'engine1' : line.rank === 2 ? 'engine2' : 'engine3',
      label: { text: String(line.rank) },
    });
  }
  return arrows;
}
