import { useMemo, useState } from 'react';

import { describeMove } from '@/lib/chess/describe';
import {
  addMove,
  getNode,
  mainLine,
  moveLabel,
  previousMove,
  removeNode,
  variationRoots,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { announce } from '@/store/announcer-store';

/** Where you are in a move tree, as kept in the URL. */
export type MoveSearch = {
  /** Position on the main line. */
  ply?: number;
  /** Move inside a variation. Wins over `ply`. */
  node?: string;
};

/** Read `?ply=` and `?node=`, dropping anything malformed. */
export function parseMoveSearch({
  ply,
  node,
}: Record<string, unknown>): MoveSearch {
  return {
    ...(Number.isInteger(ply) && { ply: ply as number }),
    // An id made only of digits arrives as a number.
    ...((typeof node === 'string' || typeof node === 'number') && {
      node: String(node),
    }),
  };
}

/** Which move the URL points at. Anything unknown means the start. */
export function findCurrentMove(
  tree: MoveTree,
  { node, ply }: MoveSearch,
): NodeId {
  if (node) return getNode(tree, node)?.id ?? null;
  if (ply) return mainLine(tree).find((n) => n.ply === ply)?.id ?? null;
  return null;
}

function searchFor(tree: MoveTree, id: NodeId): MoveSearch {
  const node = getNode(tree, id);
  if (!node) return {};
  return variationRoots(tree, id).length > 0
    ? { node: node.id }
    : { ply: node.ply };
}

type Options = {
  initialTree: MoveTree;
  search: MoveSearch;
  onNavigate: (search: MoveSearch, options: { replace: boolean }) => void;
  onSave: (tree: MoveTree) => void;
};

export type MoveTreeState = {
  tree: MoveTree;
  currentId: NodeId;
  goTo: (id: NodeId, options?: { replace?: boolean }) => void;
  /** Play a move of your own. Returns a message if it isn't legal. */
  playMove: (
    move: { uci: string } | { san: string },
    /** The position it's played in, if not the current one. */
    from?: NodeId,
  ) => string | undefined;
  /** Delete one of your own moves. Others are left alone. */
  deleteMove: (id: string) => void;
};

/**
 * A saved move tree on screen: the position lives in the URL, your own moves
 * are added as variations, and moves that came with it can't be removed.
 */
export function useMoveTree({
  initialTree,
  search,
  onNavigate,
  onSave,
}: Options): MoveTreeState {
  // The screen owns the tree while it's open, so moves show at once.
  const [tree, setTree] = useState(initialTree);
  const currentId = useMemo(
    () => findCurrentMove(tree, search),
    [tree, search],
  );

  function move(id: NodeId, from: MoveTree, replace: boolean) {
    if (id === currentId) return;
    const node = getNode(from, id);
    announce(node ? describeMove(node) : 'Starting position.');
    onNavigate(searchFor(from, id), { replace });
  }

  function update(next: MoveTree) {
    setTree(next);
    onSave(next);
  }

  return {
    tree,
    currentId,
    goTo: (id, { replace = false } = {}) => move(id, tree, replace),
    playMove(played, from = currentId) {
      const result = addMove(tree, from, played, 'user');
      if ('error' in result) return result.error;
      if (result.added) update(result.tree);
      move(result.nodeId, result.tree, false);
      return undefined;
    },
    deleteMove(id) {
      const node = getNode(tree, id);
      if (node?.source !== 'user') return;
      const next = removeNode(tree, id);
      if (!getNode(next, currentId)) move(previousMove(tree, id), next, true);
      update(next);
      announce(`Deleted ${moveLabel(node)}.`);
    },
  };
}
