import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { useSolve } from '@/hooks/use-solve';
import { moveLabel } from '@/lib/chess/move-tree';
import { fromFen } from '@/lib/chess/position';
import type { Problem, Solve } from '@/lib/chess/solve';

import { Board } from './board';
import { MoveInput } from './move-input';

type SolveBoardProps = {
  problem: Problem;
  /** After a wrong move: try again, or have the answer shown. */
  retry?: boolean;
  /** It replaces what had the focus, so start from here, not the page's top. */
  takeFocus?: boolean;
  onEnd: (solve: Solve) => void;
};

/**
 * Find the moves on the board. The answer is nowhere on screen until it's
 * found or asked for. Give it a key per problem.
 */
export function SolveBoard({
  problem,
  retry = true,
  takeFocus = false,
  onEnd,
}: SolveBoardProps) {
  const { solve, play, showAnswer } = useSolve(problem, { retry, onEnd });
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (takeFocus) container.current?.focus({ preventScroll: true });
  }, [takeFocus]);

  const { wrong, next, shown } = solve;
  const last = wrong ?? solve.played.at(-1);
  const yourMove = next === 'solver' && !wrong && !shown;
  const turn = fromFen(problem.fen).turn;
  const side = problem.opponentStarts
    ? turn === 'white'
      ? 'black'
      : 'white'
    : turn;

  return (
    <div
      ref={container}
      tabIndex={-1}
      role="group"
      aria-label="Find the move"
      className="flex min-w-0 flex-col gap-3 outline-none"
    >
      <Board
        fen={wrong?.fen ?? solve.fen}
        lastMove={last?.uci}
        highlight={wrong && 'mistake'}
        orientation={side}
        movable={yourMove}
        onMove={play}
        label={last ? `After ${moveLabel(last)}` : 'Position to solve'}
      />
      <p role="status" className="min-h-6 font-semibold">
        <Message solve={solve} side={side} retry={retry} />
      </p>
      {next !== 'nobody' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <MoveInput onMove={play} />
          <Button
            variant="ghost"
            size="sm"
            disabled={shown}
            onClick={showAnswer}
          >
            Show the answer
          </Button>
        </div>
      )}
    </div>
  );
}

function Message({
  solve: { wrong, next, shown, missed, played, problem },
  side,
  retry,
}: {
  solve: Solve;
  side: 'white' | 'black';
  retry: boolean;
}) {
  if (wrong) {
    return (
      <span className="text-error">
        ✗ <span className="font-mono">{wrong.san}</span> isn't the move.{' '}
        {retry ? 'Try again.' : "Here's the answer."}
      </span>
    );
  }
  if (next === 'nobody') {
    return missed ? (
      'That was the answer.'
    ) : (
      <span className="text-ok">✓ You found it.</span>
    );
  }
  if (shown) return 'Showing the answer…';
  if (next === 'opponent') return played.length === 0 ? 'Watch the move…' : '✓';
  const first = played.length === (problem.opponentStarts ? 1 : 0);
  return first
    ? `Find the best move for ${side === 'white' ? 'White' : 'Black'}.`
    : '✓ Right. What next?';
}
