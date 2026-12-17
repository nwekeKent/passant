import {
  addMove,
  createTree,
  mainLine,
  type MoveNode,
  type MoveTree,
} from './move-tree';

/**
 * "e4_c5_Nf3" as a tree from the starting position, for a line kept in the
 * URL. Stops before the first move that isn't legal.
 */
export const lineToTree = (line = ''): MoveTree =>
  movesToTree(line.split('_').filter(Boolean));

/** Moves in SAN as a tree, as far as they're legal. */
export function movesToTree(moves: string[]): MoveTree {
  let tree = createTree();
  let at: string | null = null;
  for (const san of moves) {
    const added = addMove(tree, at, { san }, 'book');
    if ('error' in added) break;
    tree = added.tree;
    at = added.nodeId;
  }
  return tree;
}

export const movesToLine = (moves: Pick<MoveNode, 'san'>[]) =>
  moves.map((move) => move.san).join('_');

export const treeToLine = (tree: MoveTree) => movesToLine(mainLine(tree));
