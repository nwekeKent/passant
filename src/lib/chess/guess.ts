import {
  mainLine,
  pathTo,
  type MoveNode,
  type MoveTree,
  type NodeId,
} from './move-tree';
import { fromFen, plyOf } from './position';

/** The book's main line, up to where the reader's own moves take over. */
function givenLine(tree: MoveTree): MoveNode[] {
  const line = mainLine(tree);
  const end = line.findIndex((n) => n.source === 'user');
  return end === -1 ? line : line.slice(0, end);
}

/** How far along the main line a position is, as a ply. */
export function mainLinePly(tree: MoveTree, id: NodeId): number {
  const given = new Set(givenLine(tree).map((n) => n.id));
  const last = pathTo(tree, id).findLast((n) => given.has(n.id));
  return last?.ply ?? plyOf(fromFen(tree.startFen));
}

export type Frontier = {
  /** The last main-line move that's known. `null` is the start. */
  at: NodeId;
  /** The move to guess. None at the end of the line. */
  next?: MoveNode;
};

/** Where guessing has got to, when everything up to `ply` is known (B5). */
export function frontierAt(tree: MoveTree, ply: number): Frontier {
  const line = givenLine(tree);
  return {
    at: line.findLast((n) => n.ply <= ply)?.id ?? null,
    next: line.find((n) => n.ply > ply),
  };
}

/** A move without its check mark. */
export const bareSan = (san: string) => san.replace(/[+#]$/, '');

/** Words with a move taken out, however its check is marked. */
export function maskMove(text: string, san: string): string {
  const escaped = bareSan(san).replace(/[=-]/g, '\\$&');
  return text.replace(new RegExp(`(?<!\\w)${escaped}(?!\\w)[+#]?`, 'g'), '?');
}

/**
 * The tree without what comes after the frontier, so nothing on screen gives
 * the next move away. The move being looked at is kept, with the way to it.
 */
export function hideAhead(
  tree: MoveTree,
  { at, next }: Frontier,
  keep: NodeId,
): MoveTree {
  if (!next) return tree;
  const kept = new Set(pathTo(tree, keep).map((n) => n.id));
  const trim = (nodes: MoveNode[]) =>
    nodes.filter((n) => n.id !== next.id && kept.has(n.id));
  const mask = (text?: string) => text && maskMove(text, next.san);
  if (at === null) {
    return { ...tree, comment: mask(tree.comment), root: trim(tree.root) };
  }
  const visit = (nodes: MoveNode[]): MoveNode[] => {
    const [first, ...rest] = nodes;
    if (!first) return nodes;
    const node = { ...first, comment: mask(first.comment) };
    node.children =
      first.id === at ? trim(first.children) : visit(first.children);
    return [node, ...rest];
  };
  return { ...tree, comment: mask(tree.comment), root: visit(tree.root) };
}
