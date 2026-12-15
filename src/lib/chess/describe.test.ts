import { describeMove, describePosition } from './describe';

describe('describeMove', () => {
  it.each([
    [{ san: 'Be3', uci: 'c1e3', ply: 11 }, '6.Be3. Bishop to e3.'],
    [{ san: 'exd5', uci: 'e4d5', ply: 3 }, '2.exd5. Pawn takes on d5.'],
    [{ san: 'O-O', uci: 'e8g8', ply: 8 }, '4…O-O. Castles kingside.'],
    [
      { san: 'bxa8=Q+', uci: 'b7a8q', ply: 21 },
      '11.bxa8=Q+. Pawn takes on a8, promotes to queen, check.',
    ],
    [{ san: 'Qh4#', uci: 'd8h4', ply: 4 }, '2…Qh4#. Queen to h4, checkmate.'],
  ])('%o', (node, text) => {
    expect(describeMove(node)).toBe(text);
  });
});

it('describePosition lists both sides', () => {
  expect(describePosition('4k3/8/8/8/8/8/3PP3/4K3 b - - 0 1')).toBe(
    'Black to move. White: king e1, pawns d2 e2. Black: king e8.',
  );
});
