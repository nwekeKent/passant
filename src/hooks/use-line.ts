import { useMemo } from 'react';

import { describeMove } from '@/lib/chess/describe';
import { lineToTree, movesToLine, treeToLine } from '@/lib/chess/line';
import { addMove, getNode, mainLine } from '@/lib/chess/move-tree';
import { announce } from '@/store/announcer-store';

import type { MoveTreeState } from './use-move-tree';

/** One line of moves and where you are in it, as kept in the URL. */
export type LineSearch = {
  /** "e4_c5_Nf3" */
  line?: string;
  ply?: number;
};

/** Read `?line=` and `?ply=`, dropping anything malformed. */
export function parseLineSearch({
  line,
  ply,
}: Record<string, unknown>): LineSearch {
  return {
    ...(typeof line === 'string' && line && { line }),
    ...(Number.isInteger(ply) && { ply: ply as number }),
  };
}

/**
 * Moves that aren't saved anywhere: the URL holds them. Playing something
 * else replaces the rest of the line, so there are no variations.
 */
export function useLine(
  { line, ply = 0 }: LineSearch,
  onNavigate: (search: LineSearch, options: { replace: boolean }) => void,
): MoveTreeState {
  const tree = useMemo(() => lineToTree(line), [line]);
  const moves = mainLine(tree);
  const currentId = moves[ply - 1]?.id ?? null;

  return {
    tree,
    currentId,
    goTo(id, { replace = false } = {}) {
      if (id === currentId) return;
      const node = getNode(tree, id);
      announce(node ? describeMove(node) : 'Starting position.');
      onNavigate({ line: treeToLine(tree), ply: node?.ply }, { replace });
    },
    playMove(played) {
      const added = addMove(tree, currentId, played, 'book');
      if ('error' in added) return added.error;
      const node = getNode(added.tree, added.nodeId)!;
      announce(describeMove(node));
      const before = moves.slice(0, node.ply - 1);
      onNavigate(
        {
          // The same next move keeps what comes after it.
          line: added.added ? movesToLine([...before, node]) : treeToLine(tree),
          ply: node.ply,
        },
        { replace: false },
      );
      return undefined;
    },
    // None of them is an added move, so there's none to delete.
    deleteMove() {},
  };
}
