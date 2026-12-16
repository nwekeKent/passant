import { useEffect, useRef, useState } from 'react';

import { describeMove } from '@/lib/chess/describe';
import {
  playOn,
  showAnswer,
  startSolve,
  takeBack,
  tryMove,
  type Problem,
  type Solve,
} from '@/lib/chess/solve';
import { announce } from '@/store/announcer-store';

/** Long enough to see what was played. */
const REPLY_MS = 500;
const WRONG_MS = 900;

type Options = {
  /** After a wrong move: try again, or have the answer shown. */
  retry: boolean;
  onEnd: (solve: Solve) => void;
};

/**
 * Work through a problem: replies are played for you, and wrong moves are
 * taken back. One problem per mount; give the component a key.
 */
export function useSolve(problem: Problem, { retry, onEnd }: Options) {
  const [solve, setSolve] = useState(() => startSolve(problem));
  const latestEnd = useRef(onEnd);
  useEffect(() => {
    latestEnd.current = onEnd;
  });

  useEffect(() => {
    if (solve.next === 'nobody') {
      latestEnd.current(solve);
      return;
    }
    const step = solve.wrong
      ? () => setSolve(retry ? takeBack(solve) : showAnswer(solve))
      : solve.shown || solve.next === 'opponent'
        ? () => {
            const next = playOn(solve);
            announce(describeMove(next.played.at(-1)!));
            setSolve(next);
          }
        : undefined;
    if (!step) return;
    const timer = setTimeout(step, solve.wrong ? WRONG_MS : REPLY_MS);
    return () => clearTimeout(timer);
  }, [solve, retry]);

  return {
    solve,
    /** Returns a message if the move isn't legal. */
    play(move: string): string | undefined {
      const next = tryMove(solve, move);
      if ('error' in next) return next.error;
      setSolve(next);
      return undefined;
    },
    showAnswer: () => setSolve(showAnswer(solve)),
  };
}
