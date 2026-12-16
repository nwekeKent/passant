import {
  addMove,
  countMoves,
  graft,
  backToMainLine,
  createTree,
  endOfMainLine,
  enterVariation,
  fenAt,
  getNode,
  leaveVariation,
  mainLine,
  moveLabel,
  nextMove,
  pathTo,
  previousMove,
  promoteVariation,
  removeNode,
  variationRoots,
  type MoveTree,
} from './move-tree';
import { parsePgn } from './pgn';

/** Two levels of variation: 3...a6 ⊃ 3...Nf6 ⊃ 4.d3. */
const PGN =
  '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 (3... Nf6 4. O-O (4. d3 Bc5) 4... Nxe4) (3... d6) 4. Ba4 *';

const tree = parsePgn(PGN)[0].tree;

function idOf(t: MoveTree, ...sans: string[]): string {
  let nodes = t.root;
  let id = '';
  for (const san of sans) {
    const node = nodes.find((n) => n.san === san);
    if (!node) throw new Error(`no ${san}`);
    id = node.id;
    nodes = node.children;
  }
  return id;
}
const line = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'];
const a6 = idOf(tree, ...line, 'a6');
const nf6 = idOf(tree, ...line, 'Nf6');
const d3 = idOf(tree, ...line, 'Nf6', 'd3');
const bc5 = idOf(tree, ...line, 'Nf6', 'd3', 'Bc5');
const castles = idOf(tree, ...line, 'Nf6', 'O-O');
const d6 = idOf(tree, ...line, 'd6');

describe('addMove', () => {
  it('adds a new move, reuses an existing one, makes variations', () => {
    let t = createTree();
    const first = addMove(t, null, { san: 'e4' });
    if ('error' in first) throw new Error();
    t = first.tree;
    expect(addMove(t, null, { uci: 'e2e4' })).toMatchObject({
      nodeId: first.nodeId,
      added: false,
    });
    const second = addMove(t, null, { uci: 'd2d4' }, 'user');
    if ('error' in second) throw new Error();
    expect(second.tree.root.map((n) => n.san)).toEqual(['e4', 'd4']);
    expect(second.tree.root[1]).toMatchObject({ source: 'user', ply: 1 });
    expect(t.root).toHaveLength(1);
  });

  it('refuses illegal moves and unknown parents', () => {
    expect(addMove(createTree(), null, { san: 'e5' })).toHaveProperty('error');
    expect(addMove(createTree(), 'x', { san: 'e4' })).toHaveProperty('error');
  });

  it('leaves untouched branches identical', () => {
    const result = addMove(tree, d6, { san: 'd4' });
    if ('error' in result) throw new Error();
    expect(getNode(result.tree, a6)).toBe(getNode(tree, a6));
  });
});

describe('removing and promoting', () => {
  it('deletes a move with everything after it', () => {
    const t = removeNode(tree, nf6);
    expect(getNode(t, nf6)).toBeUndefined();
    expect(getNode(t, bc5)).toBeUndefined();
    expect(getNode(t, a6)).toBeDefined();
    expect(removeNode(tree, 'missing')).toBe(tree);
  });

  it('promotes a variation over the main move', () => {
    const t = promoteVariation(tree, nf6);
    expect(mainLine(t).map((n) => n.san)).toEqual([
      ...line,
      'Nf6',
      'O-O',
      'Nxe4',
    ]);
  });
});

describe('graft', () => {
  const read = (pgn: string) => parsePgn(pgn)[0].tree;
  const base = read('1. e4 e5 2. Nf3');
  const end = endOfMainLine(base);
  const after = (moves: string) => {
    const [game] = parsePgn(`[FEN "${fenAt(base, end)}"]\n\n${moves}`);
    return game.tree;
  };

  it('appends at a move and reports the new end', () => {
    const { tree: t, endId } = graft(
      base,
      end,
      after('2... Nc6 3. Bb5'),
      'book',
    );
    expect(mainLine(t).map((n) => n.san)).toEqual([
      'e4',
      'e5',
      'Nf3',
      'Nc6',
      'Bb5',
    ]);
    expect(getNode(t, endId)).toMatchObject({ san: 'Bb5', source: 'book' });
    expect(countMoves(t)).toBe(5);
  });

  it('makes a different first move a variation', () => {
    const { tree: t, endId } = graft(
      base,
      null,
      read('1. e4 c5 2. Nc3'),
      'book',
    );
    expect(mainLine(t)).toHaveLength(3);
    expect(t.root[0].children.map((n) => n.san)).toEqual(['e5', 'c5']);
    expect(getNode(t, endId)?.san).toBe('Nc3');
  });

  it('puts book moves ahead of your own, and takes over a shared one', () => {
    const own = addMove(base, end, { san: 'd6' }, 'user');
    if ('error' in own) throw new Error();
    const ahead = graft(own.tree, end, after('2... Nc6'), 'book').tree;
    expect(getNode(ahead, end)?.children.map((n) => n.san)).toEqual([
      'Nc6',
      'd6',
    ]);
    const same = graft(own.tree, end, after('2... d6 3. d4'), 'book');
    expect(getNode(same.tree, own.nodeId)).toMatchObject({ source: 'book' });
  });
});

describe('navigation', () => {
  it('steps along the current line and stops at its ends', () => {
    expect(nextMove(tree, null)).toBe(idOf(tree, 'e4'));
    expect(previousMove(tree, idOf(tree, 'e4'))).toBeNull();
    expect(previousMove(tree, null)).toBeNull();
    expect(nextMove(tree, d3)).toBe(bc5);
    expect(nextMove(tree, bc5)).toBe(bc5);
    expect(getNode(tree, endOfMainLine(tree))?.san).toBe('Ba4');
  });

  it('enters and leaves two levels of variation', () => {
    expect(enterVariation(tree, a6)).toBe(nf6);
    expect(nextMove(tree, nf6)).toBe(castles);
    expect(enterVariation(tree, castles)).toBe(d3);
    expect(leaveVariation(tree, bc5)).toBe(castles);
    expect(leaveVariation(tree, castles)).toBe(a6);
    expect(leaveVariation(tree, a6)).toBe(a6);
  });

  it('goes on to the next alternative from a variation start', () => {
    expect(enterVariation(tree, nf6)).toBe(d6);
    expect(enterVariation(tree, d6)).toBe(d6);
    expect(enterVariation(tree, null)).toBeNull();
  });

  it('goes back to the main-line branching move from any depth', () => {
    for (const id of [nf6, castles, d3, bc5, d6]) {
      expect(backToMainLine(tree, id)).toBe(a6);
    }
    expect(backToMainLine(tree, a6)).toBe(a6);
  });

  it('lists the variations a move is inside', () => {
    expect(variationRoots(tree, bc5).map(moveLabel)).toEqual(['3…Nf6', '4.d3']);
    expect(variationRoots(tree, a6)).toEqual([]);
  });

  it('finds paths and positions', () => {
    expect(pathTo(tree, d3).map((n) => n.san)).toEqual([...line, 'Nf6', 'd3']);
    expect(pathTo(tree, 'missing')).toEqual([]);
    expect(fenAt(tree, null)).toBe(tree.startFen);
    expect(fenAt(tree, idOf(tree, 'e4'))).toContain(' b ');
  });
});
