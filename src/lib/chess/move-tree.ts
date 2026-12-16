import { nanoid } from 'nanoid';

import {
  fromFen,
  play,
  playUci,
  plyOf,
  START_FEN,
  toFen,
  type Pos,
} from './position';
import { positionKey } from './position-key';

export type MoveSource = 'book' | 'user' | 'ai';

export type MoveNode = {
  id: string;
  san: string;
  uci: string;
  fenAfter: string;
  /** Ply reached after this move: 1 after White's first move. */
  ply: number;
  nags?: number[];
  comment?: string;
  /** Comment written before the move, e.g. at the start of a variation. */
  startingComment?: string;
  /** children[0] continues the line; the rest are variations. */
  children: MoveNode[];
  source?: MoveSource;
};

export type MoveTree = {
  startFen: string;
  root: MoveNode[];
  /** Comment before the first move. */
  comment?: string;
};

/** `null` means the starting position. */
export type NodeId = string | null;

export function createTree(startFen: string = START_FEN): MoveTree {
  return { startFen, root: [] };
}

/** Moves from the start to the node, inclusive. Empty if it isn't there. */
export function pathTo(tree: MoveTree, id: NodeId): MoveNode[] {
  if (id === null) return [];
  // Iterative: a game's depth is its length, so recursion gets deep.
  const stack = tree.root.map((node) => ({ node, depth: 0 })).reverse();
  const path: MoveNode[] = [];
  while (stack.length) {
    const { node, depth } = stack.pop()!;
    path.length = depth;
    path.push(node);
    if (node.id === id) return path;
    for (let i = node.children.length - 1; i >= 0; i--) {
      stack.push({ node: node.children[i], depth: depth + 1 });
    }
  }
  return [];
}

export function getNode(tree: MoveTree, id: NodeId): MoveNode | undefined {
  return pathTo(tree, id).at(-1);
}

/** The line that starts at `nodes[0]` and always takes the first child. */
function lineFrom(nodes: MoveNode[]): MoveNode[] {
  const line: MoveNode[] = [];
  for (let node = nodes[0]; node; node = node.children[0]) line.push(node);
  return line;
}

/**
 * Where a position comes up in a tree, main line first. `undefined` when it
 * doesn't; `null` is the start.
 */
export function findPosition(tree: MoveTree, key: string): NodeId | undefined {
  if (positionKey(tree.startFen) === key) return null;
  const visit = (nodes: MoveNode[]): string | undefined => {
    for (const node of nodes) {
      if (positionKey(node.fenAfter) === key) return node.id;
      const below = visit(node.children);
      if (below) return below;
    }
    return undefined;
  };
  return visit(tree.root);
}

export function mainLine(tree: MoveTree): MoveNode[] {
  return lineFrom(tree.root);
}

export function fenAt(tree: MoveTree, id: NodeId): string {
  return getNode(tree, id)?.fenAfter ?? tree.startFen;
}

/** Siblings of path[index], itself included. */
function siblingsAt(tree: MoveTree, path: MoveNode[], index: number) {
  return index === 0 ? tree.root : path[index - 1].children;
}

/**
 * Replace the children list of `parentId`, copying only the nodes on the way
 * down so untouched branches keep their identity.
 */
function withChildren(
  tree: MoveTree,
  parentId: NodeId,
  update: (children: MoveNode[]) => MoveNode[],
): MoveTree {
  const path = pathTo(tree, parentId);
  if (path.length === 0) return { ...tree, root: update(tree.root) };
  const last = path[path.length - 1];
  let copy: MoveNode = { ...last, children: update(last.children) };
  for (let i = path.length - 1; i > 0; i--) {
    const parent = path[i - 1];
    const replacement = copy;
    copy = {
      ...parent,
      children: parent.children.map((c) =>
        c.id === replacement.id ? replacement : c,
      ),
    };
  }
  return { ...tree, root: tree.root.map((n) => (n.id === copy.id ? copy : n)) };
}

export type AddMoveResult =
  | { tree: MoveTree; nodeId: string; added: boolean }
  | { error: string };

/** A node for a move that has just been played. */
export function createNode(
  { san, uci, pos }: { san: string; uci: string; pos: Pos },
  source?: MoveSource,
): MoveNode {
  return {
    id: nanoid(10),
    san,
    uci,
    fenAfter: toFen(pos),
    ply: plyOf(pos),
    children: [],
    ...(source && { source }),
  };
}

/**
 * Add a move (SAN or UCI) after `parentId`. A move that's already there is
 * reused; a different one becomes a variation. Illegal moves are refused.
 */
export function addMove(
  tree: MoveTree,
  parentId: NodeId,
  move: { san: string } | { uci: string },
  source?: MoveSource,
): AddMoveResult {
  const parent = getNode(tree, parentId);
  if (parentId !== null && !parent) return { error: 'That move is gone' };

  const pos = fromFen(parent?.fenAfter ?? tree.startFen);
  const played = 'san' in move ? play(pos, move.san) : playUci(pos, move.uci);
  if ('error' in played) return played;

  const siblings = parent?.children ?? tree.root;
  const existing = siblings.find((n) => n.uci === played.uci);
  if (existing) return { tree, nodeId: existing.id, added: false };

  const node = createNode(played, source);
  return {
    tree: withChildren(tree, parentId, (children) => [...children, node]),
    nodeId: node.id,
    added: true,
  };
}

/** Delete a move and everything after it. */
export function removeNode(tree: MoveTree, id: string): MoveTree {
  const path = pathTo(tree, id);
  if (path.length === 0) return tree;
  return withChildren(tree, path.at(-2)?.id ?? null, (children) =>
    children.filter((c) => c.id !== id),
  );
}

/** Make the move the main continuation at its branching point. */
export function promoteVariation(tree: MoveTree, id: string): MoveTree {
  const path = pathTo(tree, id);
  if (path.length === 0) return tree;
  return withChildren(tree, path.at(-2)?.id ?? null, (children) => [
    children.find((c) => c.id === id)!,
    ...children.filter((c) => c.id !== id),
  ]);
}

/**
 * Add another tree's moves after `atId`. Moves already there are reused, a
 * different first move becomes a variation, and book moves go ahead of the
 * player's own. Returns where the added main line ends.
 */
export function graft(
  tree: MoveTree,
  atId: NodeId,
  addition: MoveTree,
  source: MoveSource,
): { tree: MoveTree; endId: NodeId } {
  const onto = pathTo(tree, atId).at(-1);
  if (atId !== null && !onto) throw new Error('That move is gone');
  const ids = new Map<string, string>();

  const merge = (existing: MoveNode[], added: MoveNode[]): MoveNode[] => {
    const result = [...existing];
    for (const node of added) {
      const index = result.findIndex((n) => n.uci === node.uci);
      const match = result[index];
      const id = match?.id ?? nanoid(10);
      ids.set(node.id, id);
      const merged: MoveNode = {
        ...node,
        ...match,
        id,
        source: match && match.source !== 'user' ? match.source : source,
        nags: match?.nags ?? node.nags,
        comment: match?.comment ?? node.comment,
        startingComment: match?.startingComment ?? node.startingComment,
        children: merge(match?.children ?? [], node.children),
      };
      if (match && match.source !== 'user') {
        result[index] = merged;
        continue;
      }
      if (match) result.splice(index, 1);
      const firstOwn = result.findIndex((n) => n.source === 'user');
      result.splice(firstOwn === -1 ? result.length : firstOwn, 0, merged);
    }
    return result;
  };

  const next = withChildren(tree, atId, (c) => merge(c, addition.root));
  const end = mainLine(addition).at(-1);
  return {
    tree: {
      ...next,
      ...(!tree.comment &&
        atId === null &&
        addition.comment && { comment: addition.comment }),
    },
    endId: end ? ids.get(end.id)! : atId,
  };
}

/**
 * A tree read from a book again, as the one already saved: moves that are in
 * both keep their saved ids, and the reader's own moves are carried over.
 * `ids` has the saved id for each new one that got replaced.
 */
export function adoptSaved(
  read: MoveTree,
  saved: MoveTree,
): { tree: MoveTree; ids: Map<string, string> } {
  const ids = new Map<string, string>();
  if (positionKey(read.startFen) !== positionKey(saved.startFen)) {
    return { tree: read, ids };
  }
  const merge = (nodes: MoveNode[], old: MoveNode[]): MoveNode[] => [
    ...nodes.map((node) => {
      const match = old.find((o) => o.uci === node.uci);
      if (!match) return node;
      ids.set(node.id, match.id);
      return {
        ...node,
        id: match.id,
        children: merge(node.children, match.children),
      };
    }),
    ...old.filter(
      (o) => o.source === 'user' && !nodes.some((n) => n.uci === o.uci),
    ),
  ];
  return { tree: { ...read, root: merge(read.root, saved.root) }, ids };
}

/** Number of moves in the whole tree, variations included. */
export function countMoves(tree: MoveTree): number {
  let count = 0;
  const stack = [...tree.root];
  while (stack.length) {
    const node = stack.pop()!;
    count++;
    stack.push(...node.children);
  }
  return count;
}

/* Navigation. Each returns where to go, or the same id if there's nowhere. */

export function nextMove(tree: MoveTree, id: NodeId): NodeId {
  const children = id === null ? tree.root : getNode(tree, id)?.children;
  return children?.[0]?.id ?? id;
}

/** The move the book or game gives next. The user's own don't count. */
export function nextGivenMove(
  tree: MoveTree,
  id: NodeId,
): MoveNode | undefined {
  const next = (getNode(tree, id)?.children ?? tree.root)[0];
  return next?.source === 'user' ? undefined : next;
}

export function previousMove(tree: MoveTree, id: NodeId): NodeId {
  return pathTo(tree, id).at(-2)?.id ?? null;
}

/**
 * Enter the first variation on this move. From a variation's own first move
 * it goes on to the next alternative, so all of them can be reached.
 */
export function enterVariation(tree: MoveTree, id: NodeId): NodeId {
  const path = pathTo(tree, id);
  if (path.length === 0) return id;
  const siblings = siblingsAt(tree, path, path.length - 1);
  const index = siblings.findIndex((n) => n.id === id);
  return siblings[index + 1]?.id ?? id;
}

/** Positions in the path where a variation starts, outermost first. */
function branchIndexes(tree: MoveTree, path: MoveNode[]): number[] {
  return path.flatMap((node, i) =>
    siblingsAt(tree, path, i)[0].id === node.id ? [] : [i],
  );
}

/** Leave the innermost variation: back to the move it's an alternative to. */
export function leaveVariation(tree: MoveTree, id: NodeId): NodeId {
  const path = pathTo(tree, id);
  const index = branchIndexes(tree, path).at(-1);
  return index === undefined ? id : siblingsAt(tree, path, index)[0].id;
}

/** Back to the main-line move where the outermost variation branched. */
export function backToMainLine(tree: MoveTree, id: NodeId): NodeId {
  const path = pathTo(tree, id);
  const index = branchIndexes(tree, path)[0];
  return index === undefined ? id : siblingsAt(tree, path, index)[0].id;
}

/** First moves of the variations the node is inside, outermost first. */
export function variationRoots(tree: MoveTree, id: NodeId): MoveNode[] {
  const path = pathTo(tree, id);
  return branchIndexes(tree, path).map((i) => path[i]);
}

export function endOfMainLine(tree: MoveTree): NodeId {
  return mainLine(tree).at(-1)?.id ?? null;
}

/** "6." before a White move, "6…" before a Black one. */
export function moveNumber(node: Pick<MoveNode, 'ply'>): string {
  return `${Math.ceil(node.ply / 2)}${node.ply % 2 === 1 ? '.' : '…'}`;
}

/** The move with its number: "6.Be3", "6…e6". */
export function moveLabel(node: Pick<MoveNode, 'ply' | 'san'>): string {
  return moveNumber(node) + node.san;
}
