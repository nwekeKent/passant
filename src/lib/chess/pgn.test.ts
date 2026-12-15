import { mainLine, type MoveNode, type MoveTree } from './move-tree';
import { commentText, parsePgn, toPgn } from './pgn';
import { START_FEN } from './position';

const FULL = `[Event "Study game"]
[Site "Home \\"board\\""]
[White "A"]
[Black "B"]
[Result "1-0"]

{ A quiet start. } 1. e4 $1 { best by test } e5 ( { The Sicilian: } 1... c5 2. Nf3 ( 2. c3 $5
{ Alapin } d5 ) 2... d6 ) ( 1... e6 ) 2. Nf3 ; rest of line comment
Nc6 3. Bb5 { [%clk 0:03:00] Ruy Lopez } 1-0
`;

/** Everything but the random ids. */
function strip(tree: MoveTree) {
  const clean = ({ id: _id, children, ...rest }: MoveNode): object => ({
    ...rest,
    children: children.map(clean),
  });
  return { ...tree, root: tree.root.map(clean) };
}
const sans = (pgn: string) => mainLine(parsePgn(pgn)[0].tree).map((n) => n.san);
const problems = (pgn: string) =>
  parsePgn(pgn).flatMap((g) => g.problems.map((p) => [p.line, p.message]));

describe('parsePgn', () => {
  it('keeps headers, comments, NAGs and nested variations', () => {
    const [game] = parsePgn(FULL);
    expect(game.problems).toEqual([]);
    expect(game.headers.Site).toBe('Home "board"');
    expect(game.tree.comment).toBe('A quiet start.');
    const [e4] = game.tree.root;
    expect(e4).toMatchObject({ nags: [1], comment: 'best by test' });
    expect(e4.children.map((n) => n.san)).toEqual(['e5', 'c5', 'e6']);
    const c5 = e4.children[1];
    expect(c5.startingComment).toBe('The Sicilian:');
    expect(c5.children.map((n) => n.san)).toEqual(['Nf3', 'c3']);
    expect(c5.children[1]).toMatchObject({ nags: [5], comment: 'Alapin' });
    expect(e4.children[0].children[0].comment).toBe('rest of line comment');
  });

  it('round-trips without loss', () => {
    const [first] = parsePgn(FULL);
    const [second] = parsePgn(toPgn(first.tree, first.headers));
    expect(second.problems).toEqual([]);
    expect(second.headers).toEqual(first.headers);
    expect(strip(second.tree)).toEqual(strip(first.tree));
  });

  it('round-trips a game that starts from a set position', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 30';
    const [game] = parsePgn(`[FEN "${fen}"]\n\n30... Kd7 31. e4 *`);
    expect(game.problems).toEqual([]);
    expect(game.tree.startFen).toBe(fen);
    expect(game.tree.root[0].ply).toBe(60);
    const [again] = parsePgn(toPgn(game.tree, game.headers));
    expect(strip(again.tree)).toEqual(strip(game.tree));
  });

  it('reads bare moves and loose formatting', () => {
    expect(sans('e4 e5 Nf3')).toEqual(['e4', 'e5', 'Nf3']);
    expect(sans('1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.0-0')).toContain('O-O');
    expect(sans('1. e4!? e5?? 2.Nf3±')).toEqual(['e4', 'e5', 'Nf3']);
    expect(parsePgn('1. e4!? e5')[0].tree.root[0].nags).toEqual([5]);
    expect(parsePgn('1. e4 e5 +-')[0].tree.root[0].children[0].nags).toEqual([
      18,
    ]);
    expect(parsePgn('1. e4 1/2-1/2')[0].headers.Result).toBe('1/2-1/2');
  });

  it('splits several games, with or without headers', () => {
    const text = `${FULL}\n[White "C"]\n\n1. d4 *\n\n1. c4 e5 0-1`;
    const games = parsePgn(text);
    expect(games.map((g) => g.tree.root[0].san)).toEqual(['e4', 'd4', 'c4']);
    expect(games[1].headers.White).toBe('C');
    expect(parsePgn('')).toEqual([]);
    expect(parsePgn(' \n ')).toEqual([]);
  });

  it('keeps the main line first when a variation repeats its move', () => {
    const [game] = parsePgn('1. e4 (1. e4 c5 2. Nf3) 1... e5 2. Nc3');
    expect(mainLine(game.tree).map((n) => n.san)).toEqual(['e4', 'e5', 'Nc3']);
    expect(game.tree.root[0].children.map((n) => n.san)).toEqual(['e5', 'c5']);
  });

  it('never puts an illegal move in the tree, and says where it is', () => {
    const [game] = parsePgn('1. e4 e5\n2. Nf3 Nc6\n3. Bb6 a6 4. Ba4');
    expect(mainLine(game.tree)).toHaveLength(4);
    expect(game.problems).toEqual([
      {
        line: 3,
        message: "Bb6 isn't a legal move after 2…Nc6",
        text: '3. Bb6 a6 4. Ba4',
      },
    ]);
  });

  it('reports each kind of damage with its line', () => {
    expect(problems('1. e4\nbanana')).toEqual([
      [2, 'Can’t read “banana” as a move'.replace('’', "'")],
    ]);
    expect(problems('1. e4\n{ never closed')[0][0]).toBe(2);
    expect(problems('1. e4\n(1. d4 d5')[0]).toEqual([
      2,
      'This “(” is never closed',
    ]);
    expect(problems('1. e4 ) e5')[0][1]).toContain('no matching');
    expect(problems('[White "A]\n\n1. e4')[0]).toEqual([
      1,
      "Can't read this header",
    ]);
    expect(problems('[White "A"]\n')[0][1]).toBe('This game has no moves');
    expect(problems('[FEN "nope"]\n\n1. e4')[0][0]).toBe(1);
    expect(problems('[Variant "Atomic"]\n\n1. e4')[0][1]).toContain('Atomic');
  });

  it('goes on reading the main line after a bad variation', () => {
    const [game] = parsePgn('1. e4 (1. e5 d5 (1... c5)) e5 2. Nf3');
    expect(mainLine(game.tree)).toHaveLength(3);
    expect(game.problems).toHaveLength(1);
  });

  it('writes no FEN header for the normal starting position', () => {
    const [game] = parsePgn('1. e4');
    expect(game.tree.startFen).toBe(START_FEN);
    expect(toPgn(game.tree)).not.toContain('FEN');
  });
});

it('commentText hides clock and arrow commands', () => {
  expect(commentText('[%clk 0:03:00] Ruy  Lopez')).toBe('Ruy Lopez');
});
