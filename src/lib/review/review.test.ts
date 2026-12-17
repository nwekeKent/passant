import { readFileSync } from 'node:fs';

import { mainLine } from '@/lib/chess/move-tree';
import { parsePgn } from '@/lib/chess/pgn';
import { START_FEN } from '@/lib/chess/position';
import type { GameReview, ReviewedPosition } from '@/lib/db/types';
import type { Score } from '@/lib/engine/score';
import type { EngineLine } from '@/lib/engine/uci';

import {
  chances,
  countLabels,
  gameAccuracy,
  moveAccuracy,
  reviewMoves,
} from './classify';
import { findOpening, type Openings } from './openings';
import { reviewFromLichess } from './lichess';
import { checkPositions, REVIEW_DEPTH, reviewGame } from './run';

const openings = JSON.parse(
  readFileSync('public/openings.json', 'utf8'),
) as Openings;

const fensOf = (pgn: string) => {
  const [{ tree }] = parsePgn(pgn);
  return [tree.startFen, ...mainLine(tree).map((n) => n.fenAfter)];
};

/** The score at which White has this share of the chances. */
const cpAt = (share: number) => Math.log(share / (1 - share)) / 0.00368208;
const at = (share: number, ...moves: string[]): ReviewedPosition => ({
  score: { cp: cpAt(share) },
  moves: (moves.length ? moves : ['a2a3']).map((uci) => ({
    uci,
    score: { cp: cpAt(share) },
  })),
});

describe('reviewMoves', () => {
  const labelAfterLosing = (lost: number) =>
    reviewMoves({ positions: [at(0.6), at(0.6 - lost)], book: 0 }, ['e2e4'])[0]
      .label;

  it.each([
    [0, 'excellent'],
    [0.019, 'excellent'],
    [0.02, 'good'],
    [0.049, 'good'],
    [0.05, 'inaccuracy'],
    [0.099, 'inaccuracy'],
    [0.1, 'mistake'],
    [0.149, 'mistake'],
    [0.15, 'blunder'],
    [0.5, 'blunder'],
  ])('losing %s of the chances is "%s"', (lost, label) => {
    expect(labelAfterLosing(lost)).toBe(label);
  });

  it('counts losses from the side that moved', () => {
    const [white, black] = reviewMoves(
      { positions: [at(0.5), at(0.5), at(0.8)], book: 0 },
      ['e2e4', 'e7e5'],
    );
    expect(white).toMatchObject({ side: 'white', lost: 0 });
    expect(black).toMatchObject({ side: 'black', label: 'blunder' });
    expect(black.lost).toBeCloseTo(0.3);
    const [first] = reviewMoves(
      { positions: [at(0.5), at(0.8)], book: 0 },
      ['e7e5'],
      'black',
    );
    expect(first).toMatchObject({ side: 'black', label: 'blunder' });
  });

  it('never faults the engine’s own choice, or book moves', () => {
    const positions = [at(0.6, 'e2e4'), at(0.3), at(0.9)];
    const moves = reviewMoves({ positions, book: 0 }, ['e2e4', 'e7e5']);
    expect(moves[0]).toMatchObject({ label: 'best', lost: 0, accuracy: 100 });
    expect(moves[0].better).toBeUndefined();
    expect(moves[1].better).toBe('a2a3');
    expect(
      reviewMoves({ positions, book: 2 }, ['d2d4', 'e7e5']).map((m) => m.label),
    ).toEqual(['book', 'book']);
  });

  it('lists the moves about as good as the best', () => {
    const score = (share: number): Score => ({ cp: cpAt(share) });
    const positions = [
      {
        score: score(0.6),
        moves: [
          { uci: 'e2e4', score: score(0.6) },
          { uci: 'd2d4', score: score(0.585) },
          { uci: 'g1f3', score: score(0.57) },
        ],
      },
      at(0.1),
    ];
    const [move] = reviewMoves({ positions, book: 0 }, ['f2f3']);
    expect(move.goodMoves).toEqual(['e2e4', 'd2d4']);
  });

  it('does not call a slower win a blunder, but a lost one it does', () => {
    const before: ReviewedPosition = {
      score: { mate: 2 },
      moves: [{ uci: 'a1a8', score: { mate: 2 } }],
    };
    const after = (score: Score) =>
      reviewMoves({ positions: [before, { score, moves: [] }], book: 0 }, [
        'a1a7',
      ])[0].label;
    expect(after({ mate: 9 })).toBe('excellent');
    expect(after({ cp: 1500 })).toBe('excellent');
    expect(after({ cp: 0 })).toBe('blunder');
    expect(after({ mate: -1 })).toBe('blunder');
  });

  it('only judges what has been looked at', () => {
    expect(
      reviewMoves({ positions: [at(0.5), at(0.5)], book: 0 }, ['a', 'b', 'c']),
    ).toHaveLength(1);
  });
});

describe('accuracy', () => {
  it('follows Lichess’s curve', () => {
    expect(moveAccuracy(0)).toBe(100);
    expect(moveAccuracy(0.1)).toBeCloseTo(64.6, 0);
    expect(moveAccuracy(0.2)).toBeCloseTo(41, 0);
    expect(moveAccuracy(1)).toBe(0);
  });

  it('is 100 for a side that gave nothing away', () => {
    const positions = [at(0.5), at(0.5), at(0.9), at(0.9), at(0.9)];
    const moves = reviewMoves({ positions, book: 0 }, ['b', 'b', 'b', 'b']);
    expect(gameAccuracy(positions, moves, 'white')).toBe(100);
    expect(gameAccuracy(positions, moves, 'black')).toBeLessThan(50);
    expect(countLabels(moves, 'black')).toMatchObject({
      blunder: 1,
      excellent: 1,
    });
  });

  it('is unknown for a side that has not moved', () => {
    const positions = [at(0.5), at(0.5)];
    const moves = reviewMoves({ positions, book: 0 }, ['b']);
    expect(gameAccuracy(positions, moves, 'black')).toBeUndefined();
  });

  it('caps chances at ten pawns', () => {
    expect(chances({ mate: 1 })).toBe(chances({ cp: 5000 }));
    expect(chances({ mate: -1 })).toBeCloseTo(1 - chances({ mate: 1 }));
  });
});

describe('findOpening', () => {
  it('names the last known position and counts the moves to it', () => {
    const found = findOpening(
      fensOf('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 h5 5. a3 *'),
      openings,
    );
    expect(found.opening).toMatch(/^Ruy Lopez/);
    expect(found.book).toBeGreaterThanOrEqual(6);
    expect(found.book).toBeLessThan(9);
  });

  it('knows a position by another move order', () => {
    const one = findOpening(
      fensOf('1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 *'),
      openings,
    );
    const two = findOpening(
      fensOf('1. c4 e6 2. Nc3 Nf6 3. d4 Bb4 *'),
      openings,
    );
    expect(one.opening).toMatch(/Nimzo-Indian/);
    expect(two).toEqual(one);
  });

  it('finds nothing in a position set up by hand', () => {
    const fens = fensOf(
      '[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n\n1. e4 Ke7 *',
    );
    expect(findOpening(fens, openings)).toEqual({ book: 0 });
  });
});

describe('reviewGame', () => {
  const line = (rank: number, move: string): EngineLine => ({
    rank,
    depth: REVIEW_DEPTH,
    score: { cp: 30 - rank },
    pv: [move],
  });
  /** Answers with a legal move and an illegal one. */
  const fake = () => {
    const asked: string[] = [];
    return {
      asked,
      async *analyse(fen: string) {
        asked.push(fen);
        const white = fen.split(' ')[1] === 'w';
        yield { ...line(1, white ? 'a2a4' : 'a7a5'), depth: 3 };
        yield line(1, white ? 'a2a3' : 'a7a6');
        yield line(2, 'e2e7');
      },
    };
  };
  const signal = () => new AbortController().signal;
  const moves = '1. e4 e5 2. Nf3 *';

  it('looks at every position and drops illegal answers', async () => {
    const saved: GameReview[] = [];
    const review = await reviewGame(fensOf(moves), {
      engine: fake(),
      openings,
      signal: signal(),
      save: (r) => void saved.push(r),
    });
    expect(review.positions).toHaveLength(4);
    expect(review.positions[0].moves).toEqual([
      { uci: 'a2a3', score: { cp: 29 } },
    ]);
    expect(review.finishedAt).toBeDefined();
    expect(saved.map((r) => !!r.finishedAt)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it('stops, then goes on from there', async () => {
    const control = new AbortController();
    let latest: GameReview | undefined;
    await expect(
      reviewGame(fensOf(moves), {
        engine: fake(),
        openings,
        signal: control.signal,
        save: (r) => {
          latest = r;
          if (r.positions.length === 2) control.abort();
        },
      }),
    ).rejects.toThrow();
    expect(latest?.positions).toHaveLength(2);
    expect(latest?.finishedAt).toBeUndefined();

    const engine = fake();
    const review = await reviewGame(fensOf(moves), {
      engine,
      openings,
      earlier: latest,
      signal: signal(),
      save: () => {},
    });
    expect(engine.asked).toHaveLength(2);
    expect(review.positions).toHaveLength(4);
  });

  it('drops the position it was on when it stopped', async () => {
    const control = new AbortController();
    const save = vi.fn();
    await expect(
      reviewGame([START_FEN], {
        engine: {
          async *analyse() {
            yield line(1, 'e2e4');
            control.abort();
          },
        },
        openings,
        signal: control.signal,
        save,
      }),
    ).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
  });

  it('starts over if the earlier one was at another depth', async () => {
    const engine = fake();
    await reviewGame([START_FEN], {
      engine,
      openings,
      earlier: { depth: 1, positions: [at(0.5)], book: 0 },
      signal: signal(),
      save: () => {},
    });
    expect(engine.asked).toHaveLength(1);
  });

  it('does not ask the engine about a finished game', async () => {
    const engine = fake();
    const review = await reviewGame(fensOf('1. f3 e5 2. g4 Qh4# 0-1'), {
      engine,
      openings,
      signal: signal(),
      save: () => {},
    });
    expect(engine.asked).toHaveLength(4);
    expect(review.positions.at(-1)).toEqual({ score: { mate: -1 }, moves: [] });
  });
});

describe('reviewFromLichess', () => {
  const fens = fensOf('1. e4 e5 2. Nf3 f6 3. Bc4 *');
  const analysis = [
    { eval: 20 },
    { eval: 22, best: 'c7c5', judgment: { name: 'Inaccuracy' } },
    { eval: 25 },
    { eval: 260, best: 'b8c6', judgment: { name: 'Blunder' } },
    { eval: 230 },
  ];
  const opening = { name: "King's Pawn Game", ply: 3 };

  it('uses what Lichess said about each move', () => {
    const review = reviewFromLichess(fens, { analysis, opening }, 9)!;
    expect(review).toMatchObject({
      source: 'lichess',
      opening: "King's Pawn Game",
      finishedAt: 9,
    });
    const moves = reviewMoves(review, ['e2e4', 'e7e5', 'g1f3', 'f7f6', 'f1c4']);
    expect(moves.map((m) => m.label)).toEqual([
      'book',
      // Faulted, though it's theory.
      'inaccuracy',
      'book',
      'blunder',
      'good',
    ]);
    expect(moves[3].better).toBe('b8c6');
    expect(moves[4].better).toBeUndefined();
  });

  it('needs an analysis of every move', () => {
    expect(reviewFromLichess(fens, {})).toBeUndefined();
    expect(
      reviewFromLichess(fens, { analysis: analysis.slice(0, 3) }),
    ).toBeUndefined();
  });

  it('knows how a finished game stands without being told', () => {
    const mate = fensOf('1. f3 e5 2. g4 Qh4# 0-1');
    const review = reviewFromLichess(mate, {
      analysis: [{ eval: -50 }, { eval: -60 }, { mate: -1 }],
    });
    expect(review?.positions.map((p) => p.score).slice(-2)).toEqual([
      { mate: -1 },
      { mate: -1 },
    ]);
  });

  it('finds other good moves for a retry, once', async () => {
    const review = reviewFromLichess(fens, { analysis, opening })!;
    const analyse = vi.fn(async function* () {
      const line = (rank: number, move: string, cp: number) => ({
        rank,
        depth: 14,
        score: { cp },
        pv: [move],
      });
      yield line(1, 'g8f6', 30);
      yield line(2, 'b8c6', 31);
      yield line(3, 'h7h5', 300);
    });
    const { signal } = new AbortController();
    const once = await checkPositions(review, fens, [3], { analyse }, signal);
    const again = await checkPositions(once, fens, [3], { analyse }, signal);
    expect(analyse).toHaveBeenCalledTimes(1);
    const moves = reviewMoves(again, ['e2e4', 'e7e5', 'g1f3', 'f7f6', 'f1c4']);
    expect(moves[3]).toMatchObject({
      label: 'blunder',
      better: 'b8c6',
      goodMoves: ['b8c6', 'g8f6'],
    });
  });
});
