import { useEffect, useMemo, useRef, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { useSolve } from '@/hooks/use-solve';
import { moveLabel } from '@/lib/chess/move-tree';
import { fromFen } from '@/lib/chess/position';
import type { Problem, Solve } from '@/lib/chess/solve';

import { Board } from './board';
import { BoardLayout } from './board-layout';
import { MoveInput } from './move-input';

type SolveBoardProps = {
  problem: Problem;
  /** The move that led to the position, if it's known. */
  before?: { uci: string; label: string };
  /** What was played here and went wrong, as UCI. An arrow until you move. */
  mistake?: string;
  /** After a wrong move: try again, or have the answer shown. */
  retry?: boolean;
  /** What to do, when it isn't to find the best move. */
  ask?: string;
  /** It replaces what had the focus, so start from here, not the page's top. */
  takeFocus?: boolean;
  onEnd: (solve: Solve) => void;
  /** Panels beside the board. */
  children?: ReactNode;
};

/**
 * Find the moves on the board. The answer is nowhere on screen until it's
 * found or asked for. Give it a key per problem.
 */
export function SolveBoard({
  problem,
  before,
  mistake,
  retry = true,
  ask,
  takeFocus = false,
  onEnd,
  children,
}: SolveBoardProps) {
  const { solve, play, showAnswer } = useSolve(problem, { retry, onEnd });
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (takeFocus) container.current?.focus({ preventScroll: true });
  }, [takeFocus]);

  const mistakeArrow = useMemo(
    () =>
      mistake && [
        {
          orig: mistake.slice(0, 2),
          dest: mistake.slice(2, 4),
          brush: 'mistake',
        },
      ],
    [mistake],
  );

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
    <BoardLayout
      controlsAt="top"
      board={
        <Board
          fen={wrong?.fen ?? solve.fen}
          lastMove={last?.uci ?? before?.uci}
          highlight={wrong && 'mistake'}
          shapes={(!last && mistakeArrow) || undefined}
          orientation={side}
          movable={yourMove}
          onMove={play}
          label={
            last
              ? `After ${moveLabel(last)}`
              : before
                ? `Position to solve, after ${before.label}`
                : 'Position to solve'
          }
        />
      }
      controls={
        <div
          ref={container}
          tabIndex={-1}
          role="group"
          aria-label="Find the move"
          className="flex min-w-0 flex-col gap-3 outline-none"
        >
          <p role="status" className="min-h-6 text-title font-semibold">
            <Message solve={solve} side={side} retry={retry} ask={ask} />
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
      }
    >
      {children}
    </BoardLayout>
  );
}

function Message({
  solve: { wrong, next, shown, missed, played, problem },
  side,
  retry,
  ask,
}: {
  solve: Solve;
  side: 'white' | 'black';
  retry: boolean;
  ask?: string;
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
    ? (ask ?? `Find the best move for ${side === 'white' ? 'White' : 'Black'}.`)
    : '✓ Right. What next?';
}
