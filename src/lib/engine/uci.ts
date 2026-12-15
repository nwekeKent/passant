import { fromFen, playUci, toFen } from '@/lib/chess/position';

import type { Score } from './score';

export type PvMove = { uci: string; san: string; fenAfter: string };

export type EngineLine = {
  /** 1 is the best line. */
  rank: number;
  depth: number;
  score: Score;
  /** UCI moves as the engine sent them. */
  pv: string[];
};

/** A score seen from the side to move, turned to White's side. */
function fromWhite(value: number, turn: 'white' | 'black'): number {
  return turn === 'white' ? value : -value || 0;
}

/**
 * Read an "info … pv …" line. Returns undefined for anything else, including
 * bound-only scores, which jump around while the engine re-searches.
 */
export function parseInfo(
  line: string,
  turn: 'white' | 'black',
): EngineLine | undefined {
  if (!line.startsWith('info ') || /\b(?:lower|upper)bound\b/.test(line)) {
    return undefined;
  }
  const depth = / depth (\d+)/.exec(line);
  const score = / score (cp|mate) (-?\d+)/.exec(line);
  const pv = / pv (.+)$/.exec(line);
  if (!depth || !score || !pv) return undefined;
  const value = fromWhite(Number(score[2]), turn);
  return {
    rank: Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1),
    depth: Number(depth[1]),
    score: score[1] === 'cp' ? { cp: value } : { mate: value },
    pv: pv[1].trim().split(/\s+/),
  };
}

/**
 * Turn a line of UCI moves into SAN, stopping at the first move that isn't
 * legal so nothing unchecked can reach the board.
 */
export function resolvePv(fen: string, pv: string[], limit = 12): PvMove[] {
  const moves: PvMove[] = [];
  let pos = fromFen(fen);
  for (const uci of pv.slice(0, limit)) {
    const result = playUci(pos, uci);
    if ('error' in result) break;
    pos = result.pos;
    moves.push({ uci: result.uci, san: result.san, fenAfter: toFen(pos) });
  }
  return moves;
}
