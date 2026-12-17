import { fromFen, gameEnd, playUci } from '@/lib/chess/position';
import type { GameReview, ReviewedPosition } from '@/lib/db/types';
import type { Score } from '@/lib/engine/score';

/** The parts of Lichess's JSON for a game that a review is made from. */
export type LichessAnalysis = {
  /** One for each move, about the position after it. White's side. */
  analysis?: {
    eval?: number;
    mate?: number;
    /** For moves it faults: what to play instead, in UCI. */
    best?: string;
    judgment?: { name: string };
  }[];
  opening?: { name: string; ply: number };
};

/** What Lichess takes the starting position to be worth. */
const START: Score = { cp: 15 };
const JUDGMENTS = ['inaccuracy', 'mistake', 'blunder'] as const;

/**
 * A review out of the analysis Lichess has already done, so nothing has to run
 * here. Undefined if there's none, or it doesn't cover every move. `fens`
 * starts with the position before the first move.
 */
export function reviewFromLichess(
  fens: string[],
  { analysis, opening }: LichessAnalysis,
  now = Date.now(),
): GameReview | undefined {
  if (!analysis?.length) return undefined;
  const positions: ReviewedPosition[] = [{ score: START, moves: [] }];
  for (let i = 1; i < fens.length; i++) {
    const entry = analysis[i - 1] ?? {};
    const score = scoreOf(fens[i], entry);
    if (!score) return undefined;
    const name = entry.judgment?.name.toLowerCase();
    const judgment = JUDGMENTS.find((known) => known === name);
    positions.push({ score, moves: [], ...(judgment && { judgment }) });
    if (entry.best) {
      const played = playUci(fromFen(fens[i - 1]), entry.best);
      const before = positions[i - 1];
      if (!('error' in played)) {
        before.moves = [{ uci: played.uci, score: before.score }];
      }
    }
  }
  return {
    source: 'lichess',
    depth: 0,
    positions,
    book: Math.min(opening?.ply ?? 0, fens.length - 1),
    ...(opening && { opening: opening.name }),
    finishedAt: now,
  };
}

function scoreOf(
  fen: string,
  entry: { eval?: number; mate?: number },
): Score | undefined {
  const pos = fromFen(fen);
  const end = gameEnd(pos);
  if (end === 'checkmate') return { mate: pos.turn === 'white' ? -1 : 1 };
  if (end) return { cp: 0 };
  if (entry.mate) return { mate: entry.mate };
  return entry.eval === undefined ? undefined : { cp: entry.eval };
}
