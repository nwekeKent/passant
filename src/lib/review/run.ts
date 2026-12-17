import { fromFen, gameEnd, playUci } from '@/lib/chess/position';
import type { GameReview, ReviewedPosition } from '@/lib/db/types';
import type { AnalyseOptions } from '@/lib/engine/engine';
import type { EngineLine } from '@/lib/engine/uci';

import { findOpening, type Openings } from './openings';

export const REVIEW_DEPTH = 14;
// It runs on one core while you do other things, so no position gets long.
const FULL: AnalyseOptions = { depth: REVIEW_DEPTH, multiPv: 3, seconds: 1 };
/** For opening theory, which is called "book" whatever the engine says. */
const QUICK: AnalyseOptions = { depth: 8, multiPv: 1, seconds: 1 };

type Analyser = {
  analyse(fen: string, options: AnalyseOptions): AsyncIterable<EngineLine>;
};

async function reviewPosition(
  engine: Analyser,
  fen: string,
  options: AnalyseOptions,
  signal: AbortSignal,
): Promise<ReviewedPosition> {
  const pos = fromFen(fen);
  const end = gameEnd(pos);
  if (end === 'checkmate') {
    return { score: { mate: pos.turn === 'white' ? -1 : 1 }, moves: [] };
  }
  if (end) return { score: { cp: 0 }, moves: [] };

  const lines: EngineLine[] = [];
  for await (const line of engine.analyse(fen, options)) {
    lines[line.rank - 1] = line;
  }
  // A stopped search ends early, with lines that aren't worth keeping.
  signal.throwIfAborted();
  const moves = lines.filter(Boolean).flatMap(({ pv, score }) => {
    const played = playUci(pos, pv[0]);
    return 'error' in played ? [] : [{ uci: played.uci, score }];
  });
  if (!moves.length) throw new Error('The engine gave no answer');
  return { score: moves[0].score, moves };
}

/**
 * Go through a game position by position, from where `earlier` stopped. `save`
 * gets the review after each one. Rejects when `signal` aborts.
 */
export async function reviewGame(
  fens: string[],
  {
    engine,
    openings,
    earlier,
    signal,
    turn = async () => {},
    save,
  }: {
    engine: Analyser;
    openings: Openings;
    earlier?: GameReview;
    signal: AbortSignal;
    /** Wait for it before each position. */
    turn?: () => Promise<void>;
    save: (review: GameReview) => void | Promise<void>;
  },
): Promise<GameReview> {
  const goesOn =
    !earlier?.source &&
    earlier?.depth === REVIEW_DEPTH &&
    earlier.positions.length <= fens.length;
  let review: GameReview = {
    depth: REVIEW_DEPTH,
    positions: goesOn ? earlier.positions : [],
    ...findOpening(fens, openings),
  };
  for (const fen of fens.slice(review.positions.length)) {
    await turn();
    signal.throwIfAborted();
    const position = await reviewPosition(
      engine,
      fen,
      // The move out of theory is judged, so the position before it counts.
      review.positions.length < review.book ? QUICK : FULL,
      signal,
    );
    const positions = [...review.positions, position];
    review = {
      ...review,
      positions,
      ...(positions.length === fens.length && { finishedAt: Date.now() }),
    };
    await save(review);
  }
  return review;
}

/**
 * Lichess gives one better move for each mistake. Find the others that are
 * about as good, so they count when you try again. Its own choice stays first.
 */
export async function checkPositions(
  review: GameReview,
  fens: string[],
  indices: number[],
  engine: Analyser,
  signal: AbortSignal,
): Promise<GameReview> {
  const positions = [...review.positions];
  for (const i of indices) {
    const before = positions[i];
    if (before.checked) continue;
    const { moves } = await reviewPosition(engine, fens[i], FULL, signal);
    const [choice] = before.moves;
    positions[i] = {
      ...before,
      checked: true,
      moves: choice
        ? [
            { uci: choice.uci, score: moves[0]?.score ?? choice.score },
            ...moves.filter((move) => move.uci !== choice.uci),
          ]
        : moves,
    };
  }
  return { ...review, positions };
}
