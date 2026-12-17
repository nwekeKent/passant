import { START_FEN } from './position';
import {
  playOn,
  showAnswer,
  startSolve,
  takeBack,
  tryMove,
  type Solve,
} from './solve';

const puzzle = {
  fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'],
  opponentStarts: true,
};
const ok = (solve: Solve | { error: string }) => {
  if ('error' in solve) throw new Error(solve.error);
  return solve;
};

describe('solving', () => {
  it('plays a puzzle through, replies included', () => {
    let solve = startSolve(puzzle);
    expect(solve.next).toBe('opponent');
    solve = playOn(solve);
    expect(solve.next).toBe('solver');
    solve = ok(tryMove(solve, 'a2e6'));
    expect(solve.next).toBe('opponent');
    solve = ok(tryMove(playOn(solve), 'Qf8'));
    expect(solve).toMatchObject({ next: 'nobody', missed: false });
    expect(solve.played.map((m) => m.san)).toEqual([
      'Kd7',
      'Be6+',
      'Kd8',
      'Qf8#',
    ]);
  });

  it('marks a wrong move, then lets you try again', () => {
    const solve = playOn(startSolve(puzzle));
    const wrong = ok(tryMove(solve, 'f7f8'));
    expect(wrong).toMatchObject({
      missed: true,
      fen: solve.fen,
      wrong: { san: 'Qf8' },
    });
    expect(tryMove(wrong, 'a2e6')).toHaveProperty('error');
    const right = ok(tryMove(takeBack(wrong), 'a2e6'));
    expect(right).toMatchObject({ missed: true, next: 'opponent' });
  });

  it('refuses illegal moves without counting them', () => {
    const solve = playOn(startSolve(puzzle));
    expect(tryMove(solve, 'a1a2')).toHaveProperty('error');
    expect(solve.missed).toBe(false);
  });

  it('accepts any checkmate', () => {
    // Both Ra8 and Rb8 mate.
    const solve = startSolve({
      fen: '6k1/5ppp/8/8/8/8/8/RR4K1 w - - 0 1',
      moves: ['a1a8'],
    });
    expect(tryMove(solve, 'b1b8')).toMatchObject({
      next: 'nobody',
      missed: false,
    });
  });

  it('accepts castling in either notation', () => {
    const solve = startSolve({
      fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
      moves: ['O-O'],
    });
    expect(tryMove(solve, 'e1g1')).toMatchObject({ next: 'nobody' });
    expect(tryMove(solve, 'e1h1')).toMatchObject({ next: 'nobody' });
  });

  it('plays the rest when the answer is shown', () => {
    let solve = showAnswer(startSolve({ fen: START_FEN, moves: ['e4'] }));
    expect(solve).toMatchObject({ missed: true, shown: true });
    solve = playOn(solve);
    expect(solve).toMatchObject({ next: 'nobody', missed: true });
  });

  it('takes another move that is as good, only at the end', () => {
    const one = { fen: START_FEN, moves: ['e4'], alsoGood: ['d4', 'e5'] };
    expect(ok(tryMove(startSolve(one), 'd2d4'))).toMatchObject({
      next: 'nobody',
      missed: false,
    });
    expect(ok(tryMove(startSolve(one), 'c4')).wrong?.san).toBe('c4');
    const two = { ...one, moves: ['e4', 'e5', 'Nf3'] };
    expect(ok(tryMove(startSolve(two), 'd4')).wrong?.san).toBe('d4');
  });
});
