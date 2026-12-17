import type { Side } from '@/lib/chess/position';
import type { GameReview, ReviewedPosition } from '@/lib/db/types';
import { winShare, type Score } from '@/lib/engine/score';

export type MoveLabel =
  | 'book'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export const LABELS: MoveLabel[] = [
  'book',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
];

export type ReviewedMove = {
  side: Side;
  label: MoveLabel;
  /** Share of the winning chances given away, 0–1. */
  lost: number;
  /** 0–100, as Lichess works it out. */
  accuracy: number;
  /** UCI. The engine's choice, if it isn't the move played. */
  better?: string;
  /** UCI. The engine's choice and the moves about as good, best first. */
  goodMoves: string[];
};

/** Up to this much worse than the best move is "about as good". */
const EXCELLENT = 0.02;
/** Where Lichess draws the lines, so both kinds of review agree. */
const LIMITS: [number, MoveLabel][] = [
  [0.15, 'blunder'],
  [0.1, 'mistake'],
  [0.05, 'inaccuracy'],
  [EXCELLENT, 'good'],
];

/**
 * White's share of the chances, 0–1. As on Lichess, nothing counts for more
 * than ten pawns, so a quick win isn't a blunder next to a mate.
 */
export function chances(score: Score): number {
  if ('mate' in score) return winShare({ cp: score.mate > 0 ? 1000 : -1000 });
  return winShare({ cp: Math.max(-1000, Math.min(1000, score.cp)) });
}

const forSide = (score: Score, side: Side) =>
  side === 'white' ? chances(score) : 1 - chances(score);

/** Lichess's formula (modules/analyse AccuracyPercent.scala in lila). */
export function moveAccuracy(lost: number): number {
  if (lost <= 0) return 100;
  const raw =
    103.1668100711649 * Math.exp(-0.04354415386753951 * lost * 100) -
    3.166924740191411;
  return Math.min(100, Math.max(0, raw + 1));
}

// Comparisons shouldn't hang on the last bit of a floating-point number.
const atLeast = (value: number, limit: number) => value >= limit - 1e-9;

/** What to say about each move. `played` is the game's moves as UCI. */
export function reviewMoves(
  {
    positions,
    book,
    source,
  }: Pick<GameReview, 'positions' | 'book' | 'source'>,
  played: string[],
  firstSide: Side = 'white',
): ReviewedMove[] {
  const moves: ReviewedMove[] = [];
  for (let i = 0; i < played.length && i + 1 < positions.length; i++) {
    const side: Side =
      (i % 2 === 0) === (firstSide === 'white') ? 'white' : 'black';
    const before = positions[i];
    const best = before.moves[0]?.uci;
    const isBest = best === played[i];
    const lost = isBest
      ? 0
      : Math.max(
          0,
          forSide(before.score, side) - forSide(positions[i + 1].score, side),
        );
    let label: MoveLabel = 'excellent';
    const { judgment } = positions[i + 1];
    // Lichess faults some book moves too.
    if (judgment) label = judgment;
    else if (i < book) label = 'book';
    else if (isBest) label = 'best';
    else if (source === 'lichess') {
      // It would have said if it were worse. It doesn't say which were best.
      label = atLeast(lost, EXCELLENT) ? 'good' : 'excellent';
    } else {
      label = LIMITS.find(([limit]) => atLeast(lost, limit))?.[1] ?? label;
    }
    moves.push({
      side,
      label,
      lost,
      accuracy: moveAccuracy(lost),
      goodMoves: goodMoves(before, side),
      ...(!isBest && best && { better: best }),
    });
  }
  return moves;
}

function goodMoves({ moves }: ReviewedPosition, side: Side): string[] {
  if (!moves.length) return [];
  const best = forSide(moves[0].score, side);
  return moves
    .filter((move) => !atLeast(best - forSide(move.score, side), EXCELLENT))
    .map((move) => move.uci);
}

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

function deviation(values: number[]): number {
  const middle = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - middle) ** 2)));
}

/**
 * A side's accuracy over the game, 0–100, as Lichess works it out: moves count
 * for more where the game swung, and one bad move pulls it down. Undefined if
 * that side hasn't moved.
 */
export function gameAccuracy(
  positions: Pick<ReviewedPosition, 'score'>[],
  moves: Pick<ReviewedMove, 'side' | 'accuracy'>[],
  side: Side,
): number | undefined {
  const all = positions.map(({ score }) => chances(score) * 100);
  const size = Math.max(2, Math.min(8, Math.floor(moves.length / 10)));
  const weightAt = (i: number) => {
    const from = Math.max(0, Math.min(i - size + 2, all.length - size));
    const spread = deviation(all.slice(from, from + size));
    return Math.max(0.5, Math.min(12, spread));
  };
  const own = moves.flatMap((move, i) =>
    move.side === side ? [{ value: move.accuracy, weight: weightAt(i) }] : [],
  );
  if (!own.length) return undefined;
  const weights = own.reduce((sum, { weight }) => sum + weight, 0);
  const weighted =
    own.reduce((sum, { value, weight }) => sum + value * weight, 0) / weights;
  // A move worth nothing would make the harmonic mean nothing as well.
  const harmonic =
    own.length /
    own.reduce((sum, { value }) => sum + 1 / Math.max(value, 1), 0);
  return (weighted + harmonic) / 2;
}

export function countLabels(
  moves: ReviewedMove[],
  side: Side,
): Record<MoveLabel, number> {
  const counts = Object.fromEntries(LABELS.map((l) => [l, 0])) as Record<
    MoveLabel,
    number
  >;
  for (const move of moves) if (move.side === side) counts[move.label]++;
  return counts;
}
