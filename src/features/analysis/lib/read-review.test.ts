import { addMove, mainLine } from '@/lib/chess/move-tree';
import { parsePgn } from '@/lib/chess/pgn';
import type { GameReview } from '@/lib/db';

import { mistakesOf, readReview } from './read-review';

const [{ tree }] = parsePgn('1. e4 e5 2. Qh5 Ke7 3. Qxe5# 1-0');
const position = (cp: number, ...moves: string[]) => ({
  score: { cp },
  moves: moves.map((uci, i) => ({ uci, score: { cp: cp - i } })),
});
const review: GameReview = {
  depth: 16,
  book: 2,
  positions: [
    position(30, 'e2e4'),
    position(30, 'e7e5'),
    position(30, 'g1f3'),
    position(0, 'b8c6', 'd8f6', 'e8e7'),
    { score: { mate: 1 }, moves: [{ uci: 'h5e5', score: { mate: 1 } }] },
    { score: { mate: 1 }, moves: [] },
  ],
  finishedAt: 1,
};

describe('readReview', () => {
  it('matches what it says with the moves', () => {
    const { moves, marks } = readReview(tree, review);
    expect(moves.map((m) => m.label)).toEqual([
      'book',
      'book',
      'good',
      'blunder',
      'best',
    ]);
    expect([...marks]).toEqual([[mainLine(tree)[3].id, 'blunder']]);
  });

  it('leaves out moves added at the end', () => {
    const [{ tree: short }] = parsePgn('1. e4 e5 *');
    const last = mainLine(short)[1].id;
    const added = addMove(short, last, { san: 'Nf3' }, 'user');
    if ('error' in added) throw new Error(added.error);
    expect(readReview(added.tree, review).moves).toHaveLength(2);
  });
});

describe('mistakesOf', () => {
  it('gives the position before, the answer, and others as good', () => {
    const read = readReview(tree, review);
    expect(mistakesOf(read, 'white')).toEqual([]);
    const [mistake] = mistakesOf(read, 'black');
    expect(mistake).toMatchObject({
      played: '2…Ke7',
      answer: 'Nc6',
      // Not the move played, though the engine's lines put it close.
      alsoGood: ['Qf6'],
    });
    expect(mistake.fen).toBe(mainLine(tree)[2].fenAfter);
  });
});
