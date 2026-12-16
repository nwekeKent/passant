import { frontierAt, hideAhead, mainLinePly, maskMove } from './guess';
import { addMove, getNode, mainLine, type MoveTree } from './move-tree';
import { parsePgn, toPgn } from './pgn';

const read = (pgn: string): MoveTree => {
  const [{ tree }] = parsePgn(pgn);
  return tree;
};

describe('guessing', () => {
  const tree = read(
    '1. e4 e5 (1... c5 2. Nf3) 2. Nf3 {Now Nc6 is natural, not Nc3.} Nc6 (2... d6) 3. Bb5 *',
  );
  const line = mainLine(tree);

  it('knows how far you are, from variations too', () => {
    expect(mainLinePly(tree, null)).toBe(0);
    expect(mainLinePly(tree, line[2].id)).toBe(3);
    const sicilian = tree.root[0].children[1].children[0];
    expect(mainLinePly(tree, sicilian.id)).toBe(1);
  });

  it('leaves nothing of the next move on screen', () => {
    const frontier = frontierAt(tree, 3);
    expect(frontier.next?.san).toBe('Nc6');
    const hidden = toPgn(hideAhead(tree, frontier, line[2].id));
    expect(hidden).toContain('1... c5');
    expect(hidden).toContain('Now ? is natural, not Nc3.');
    for (const gone of ['Nc6', 'd6', 'Bb5']) expect(hidden).not.toContain(gone);
  });

  it('can start before the first move, and ends with the line', () => {
    const start = frontierAt(tree, 0);
    expect(start).toMatchObject({ at: null, next: { san: 'e4' } });
    expect(hideAhead(tree, start, null).root).toEqual([]);
    const end = frontierAt(tree, 5);
    expect(end.next).toBeUndefined();
    expect(hideAhead(tree, end, null)).toBe(tree);
  });

  it("keeps the reader's own line when it's on the board", () => {
    const added = addMove(tree, line[2].id, { san: 'Nf6' }, 'user');
    if ('error' in added) throw new Error(added.error);
    const frontier = frontierAt(added.tree, 3);
    const onBoard = hideAhead(added.tree, frontier, added.nodeId);
    expect(getNode(onBoard, added.nodeId)?.san).toBe('Nf6');
    expect(getNode(onBoard, line[3].id)).toBeUndefined();
    const away = hideAhead(added.tree, frontier, line[2].id);
    expect(getNode(away, added.nodeId)).toBeUndefined();
  });

  it('takes whole moves out of text', () => {
    expect(maskMove('Qb8+! and Qb8#, not aQb81', 'Qb8+')).toBe(
      '?! and ?, not aQb81',
    );
    expect(maskMove('O-O-O or O-O', 'O-O-O')).toBe('? or O-O');
  });
});
