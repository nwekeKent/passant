import type { MoveMark } from '@/components/chess';
import type { MoveNode, MoveTree } from '@/lib/chess/move-tree';
import { moveLabel } from '@/lib/chess/move-tree';
import { fromFen, playUci } from '@/lib/chess/position';
import { givenMoves, type GameReview } from '@/lib/db';
import {
  reviewMoves,
  type ReviewedMove,
  type Side,
} from '@/lib/review/classify';

export type JudgedMove = ReviewedMove & {
  node: MoveNode;
  /** The position it was played from. */
  fen: string;
};

export type ReadReview = {
  review: GameReview;
  moves: JudgedMove[];
  marks: Map<string, MoveMark>;
};

const isMark = (label: string): label is MoveMark =>
  label === 'inaccuracy' || label === 'mistake' || label === 'blunder';

/** A finished review, matched with the moves on the board. */
export function readReview(tree: MoveTree, review: GameReview): ReadReview {
  const nodes = givenMoves(tree);
  const judged = reviewMoves(
    review,
    nodes.map((node) => node.uci),
    fromFen(tree.startFen).turn,
  );
  const moves = judged.map((move, i) => ({
    ...move,
    node: nodes[i],
    fen: i === 0 ? tree.startFen : nodes[i - 1].fenAfter,
  }));
  return {
    review,
    moves,
    marks: new Map(
      moves.flatMap(({ node, label }) =>
        isMark(label) ? [[node.id, label]] : [],
      ),
    ),
  };
}

/** A move as it's written, from the position it's played in. */
export function sanOf(fen: string, uci: string): string | undefined {
  const played = playUci(fromFen(fen), uci);
  return 'error' in played ? undefined : played.san;
}

export type MistakeToRetry = {
  id: string;
  /** Which position of the game it is, the first one being 0. */
  index: number;
  fen: string;
  /** "12…Nf6", as played. */
  played: string;
  /** The same as UCI. */
  playedUci: string;
  /** The other side's move before it. */
  before?: { uci: string; label: string };
  /** SAN. */
  answer: string;
  alsoGood: string[];
};

/** The positions where a side made a mistake or a blunder. */
export function mistakesOf(
  { moves }: ReadReview,
  side: Side,
): MistakeToRetry[] {
  return moves.flatMap((move, index) => {
    if (move.side !== side) return [];
    if (move.label !== 'mistake' && move.label !== 'blunder') return [];
    const answer = move.better && sanOf(move.fen, move.better);
    if (!answer) return [];
    const before = moves[index - 1]?.node;
    return {
      id: move.node.id,
      index,
      fen: move.fen,
      played: moveLabel(move.node),
      playedUci: move.node.uci,
      ...(before && {
        before: { uci: before.uci, label: moveLabel(before) },
      }),
      answer,
      alsoGood: move.goodMoves.flatMap((uci) => {
        // What was played can't be right, however close the engine's lines.
        if (uci === move.better || uci === move.node.uci) return [];
        return sanOf(move.fen, uci) ?? [];
      }),
    };
  });
}
