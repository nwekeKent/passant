import { useEffect, useRef, useState } from 'react';

import type { GuessOutcome, Peek } from '@/components/chess';
import type { MoveTreeState } from '@/hooks';
import { frontierAt, hideAhead, mainLinePly } from '@/lib/chess/guess';
import {
  fenAt,
  type MoveNode,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { fromFen, play, playUci, toFen } from '@/lib/chess/position';

/** Long enough to see your own move before the book's replaces it. */
const WRONG_MS = 1200;

/**
 * How far into an example the moves are known. Everything up to the position
 * you turn guessing on at counts, and whatever you get to after that.
 */
export function useGuessProgress(
  on: boolean,
  example: { id: number; tree: MoveTree } | undefined,
  currentId: NodeId,
) {
  const key = `${example?.id} ${on}`;
  const here = example ? mainLinePly(example.tree, currentId) : 0;
  const [known, setKnown] = useState({ key, ply: here });
  const [score, setScore] = useState({ right: 0, asked: 0 });
  const ply = known.key === key ? Math.max(known.ply, here) : here;
  if (known.key !== key || known.ply !== ply) setKnown({ key, ply });
  return {
    on,
    ply,
    reveal: (to: number) => setKnown({ key, ply: to }),
    score,
    count: (right: boolean) =>
      setScore((s) => ({
        right: s.right + (right ? 1 : 0),
        asked: s.asked + 1,
      })),
  };
}

export type GuessProgress = ReturnType<typeof useGuessProgress>;

type Tried = GuessOutcome & {
  uci: string;
  fen: string;
  from: NodeId;
  book: MoveNode;
  /** The wrong move is still on the board. */
  showing: boolean;
};

/** Guess the book's next move on the board (B5). Main line only. */
export function useGuess(moves: MoveTreeState, progress: GuessProgress) {
  const { tree, currentId } = moves;
  const { on } = progress;
  const [last, setLast] = useState<Tried>();
  const frontier = frontierAt(tree, progress.ply);
  const next = on ? frontier.next : undefined;
  const asking = !!next && currentId === frontier.at;
  const showing = on && !!last?.showing;
  const fen = fenAt(tree, currentId);

  const moveOn = (to: MoveNode) => {
    progress.reveal(to.ply);
    moves.goTo(to.id, { replace: true });
  };
  const finish = useRef<() => void>(null);
  useEffect(() => {
    finish.current = () => {
      if (!last) return;
      setLast({ ...last, showing: false });
      moveOn(last.book);
    };
  });
  useEffect(() => {
    if (!showing) return;
    const timer = setTimeout(() => finish.current?.(), WRONG_MS);
    return () => clearTimeout(timer);
  }, [showing]);

  const playMove: MoveTreeState['playMove'] = (move, from) => {
    if (!asking || !next || showing) return moves.playMove(move, from);
    const pos = fromFen(fen);
    const played = 'san' in move ? play(pos, move.san) : playUci(pos, move.uci);
    if ('error' in played) return played.error;
    const right = played.uci === next.uci;
    progress.count(right);
    setLast({
      right,
      book: next,
      tried: played.san,
      uci: played.uci,
      fen: toFen(played.pos),
      from: currentId,
      showing: !right,
    });
    if (right) moveOn(next);
    return undefined;
  };

  const outcome =
    on && last && (showing || currentId === last.book.id) ? last : undefined;
  const peek: Peek | undefined =
    showing && last
      ? { fen: last.fen, lastMove: last.uci, highlight: 'mistake' }
      : undefined;

  return {
    /** Without anything that gives the next move away. */
    tree: on ? hideAhead(tree, frontier, currentId) : tree,
    playMove,
    hidden: next,
    /** The next move is being asked for, so nothing may give it away. */
    asking,
    peek,
    prompt: {
      side: asking && !showing ? fromFen(fen).turn : undefined,
      outcome,
      score: progress.score,
      onReveal: () => next && moveOn(next),
    },
    /** Puts the wrong move on the board, as a variation of your own. */
    lookAtMine:
      outcome && !outcome.right && !showing
        ? () => moves.playMove({ uci: last!.uci }, last!.from)
        : undefined,
  };
}
