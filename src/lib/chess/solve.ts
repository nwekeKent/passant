import {
  fromFen,
  play,
  playUci,
  plyOf,
  toFen,
  type PlayedMove,
} from './position';

/** A line to find, move by move: a puzzle, or one move from a saved position. */
export type Problem = {
  fen: string;
  /** UCI or SAN. */
  moves: string[];
  /** A puzzle starts with the opponent's move, which sets the problem. */
  opponentStarts?: boolean;
  /** Other moves that end it as well as the last one does. UCI or SAN. */
  alsoGood?: string[];
};

export type SolvedMove = { san: string; uci: string; ply: number; fen: string };

export type Solve = {
  problem: Problem;
  /** What has been played, the opponent's moves included. */
  played: SolvedMove[];
  fen: string;
  /** Whose move is next. `nobody` when it's over. */
  next: 'opponent' | 'solver' | 'nobody';
  /** A wrong move was tried, or the answer was shown. */
  missed: boolean;
  /** The rest is being played out. */
  shown: boolean;
  /** The wrong move just tried, until it's taken back. */
  wrong?: SolvedMove;
};

export function startSolve(problem: Problem): Solve {
  return settle({
    problem,
    played: [],
    fen: problem.fen,
    next: 'solver',
    missed: false,
    shown: false,
  });
}

function settle(solve: Solve): Solve {
  const { problem, played } = solve;
  const over = played.length >= problem.moves.length;
  const solvers = played.length % 2 === (problem.opponentStarts ? 1 : 0);
  return { ...solve, next: over ? 'nobody' : solvers ? 'solver' : 'opponent' };
}

const toMove = ({ san, uci, pos }: PlayedMove): SolvedMove => ({
  san,
  uci,
  ply: plyOf(pos),
  fen: toFen(pos),
});

/** UCI first: "b1c3" is never SAN, while "e4" is never UCI. */
function playEither(fen: string, move: string) {
  const pos = fromFen(fen);
  const played = playUci(pos, move);
  return 'error' in played ? play(pos, move) : played;
}

/** Play the next move of the line: the opponent's, or the shown answer. */
export function playOn(solve: Solve): Solve {
  const move = solve.problem.moves[solve.played.length];
  if (!move) return solve;
  const played = playEither(solve.fen, move);
  if ('error' in played) throw new Error(played.error);
  const done = toMove(played);
  return settle({
    ...solve,
    wrong: undefined,
    played: [...solve.played, done],
    fen: done.fen,
  });
}

/** Try a move. Illegal ones return an error and change nothing. */
export function tryMove(solve: Solve, move: string): Solve | { error: string } {
  if (solve.next !== 'solver' || solve.wrong) {
    return { error: "It isn't your move" };
  }
  const played = playEither(solve.fen, move);
  if ('error' in played) return played;
  const answer = playEither(
    solve.fen,
    solve.problem.moves[solve.played.length],
  );
  if ('error' in answer) throw new Error(answer.error);
  if (played.uci === answer.uci) return playOn(solve);
  const tried = toMove(played);
  const isLast = solve.played.length === solve.problem.moves.length - 1;
  const alsoGood =
    isLast &&
    solve.problem.alsoGood?.some((other) => {
      const known = playEither(solve.fen, other);
      return !('error' in known) && known.uci === played.uci;
    });
  // Any checkmate is as good as the expected one, and ends it.
  if (alsoGood || played.pos.isCheckmate()) {
    return {
      ...solve,
      played: [...solve.played, tried],
      fen: tried.fen,
      next: 'nobody',
    };
  }
  return { ...solve, wrong: tried, missed: true };
}

export function takeBack(solve: Solve): Solve {
  return { ...solve, wrong: undefined };
}

export function showAnswer(solve: Solve): Solve {
  return { ...solve, wrong: undefined, missed: true, shown: true };
}
