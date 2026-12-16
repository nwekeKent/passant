import { readFileSync } from 'node:fs';
import path from 'node:path';

import { playOn, startSolve } from '@/lib/chess/solve';

import {
  countSolved,
  LEVELS,
  levelOf,
  nextPuzzle,
  parsePuzzles,
  TOPICS,
  type PoolIndex,
  type Puzzle,
} from '.';

describe('nextPuzzle', () => {
  const puzzle = (id: string, topics: Puzzle['topics']) =>
    ({ id, topics }) as Puzzle;
  const all = [
    puzzle('a', ['fork']),
    puzzle('b', ['pin']),
    puzzle('c', ['fork']),
  ];

  it('prefers one that has not been seen, on the topic', () => {
    const seen = new Map([['a', 1]]);
    expect(nextPuzzle(all, seen, { topic: 'fork' })?.id).toBe('c');
    expect(nextPuzzle(all, new Map(), {}, () => 0.999)?.id).toBe('c');
    expect(nextPuzzle(all, new Map(), { topic: 'skewer' })).toBeUndefined();
  });

  it('then goes back to the oldest, not the current one', () => {
    const seen = new Map([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]);
    expect(nextPuzzle(all, seen)?.id).toBe('a');
    expect(nextPuzzle(all, seen, { not: 'a' })?.id).toBe('b');
    expect(nextPuzzle(all, seen, { topic: 'pin', not: 'b' })?.id).toBe('b');
  });
});

it('puts ratings in levels', () => {
  expect([400, 1199, 1200, 1799, 1800, 2900].map(levelOf)).toEqual([
    'beginner',
    'beginner',
    'easy',
    'medium',
    'hard',
    'expert',
  ]);
});

it('counts each solved puzzle once, for all its topics', () => {
  const go = (puzzleId: string, solved: boolean) => ({
    puzzleId,
    rating: 1250,
    topics: ['fork', 'endgame'] as Puzzle['topics'],
    solved,
  });
  const solved = countSolved([go('a', false), go('a', true), go('a', true)]);
  expect(solved.level('easy')).toBe(1);
  expect(solved.topic('easy', 'endgame')).toBe(1);
  expect(solved.topic('easy', 'pin')).toBe(0);
  expect(solved.level('hard')).toBe(0);
});

it('skips damaged lines', () => {
  expect(parsePuzzles('\nx,y\nid,fen,e2e4 e7e5,1500,pin unknown\n')).toEqual([
    {
      id: 'id',
      fen: 'fen',
      moves: ['e2e4', 'e7e5'],
      rating: 1500,
      topics: ['pin'],
    },
  ]);
});

describe('the pool that ships', () => {
  const read = (file: string) =>
    readFileSync(path.resolve('public/puzzles', file), 'utf8');
  const index = JSON.parse(read('index.json')) as PoolIndex;
  const ids = new Set<string>();

  it.each(LEVELS)(
    '$id: every puzzle is legal and counted',
    ({ id }) => {
      const puzzles = parsePuzzles(read(`${id}.csv`));
      expect(puzzles).toHaveLength(index.levels[id].total);
      for (const topic of TOPICS) {
        const count = puzzles.filter((p) => p.topics.includes(topic.id)).length;
        expect(count).toBe(index.levels[id].topics[topic.id]);
      }
      for (const { fen, moves, rating, id: puzzleId } of puzzles) {
        ids.add(puzzleId);
        expect(levelOf(rating)).toBe(id);
        expect(moves.length % 2).toBe(0);
        // Throws on an illegal move.
        let solve = startSolve({ fen, moves, opponentStarts: true });
        while (solve.next !== 'nobody') solve = playOn(solve);
      }
    },
    60_000,
  );

  it('has no repeats', () => {
    expect(ids.size).toBe(index.total);
  });
});
