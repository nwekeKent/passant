import { START_FEN } from './position';
import {
  checkFen,
  checkSetup,
  pieceAt,
  possibleCastling,
  setupFromFen,
  withPiece,
} from './setup';

describe('checkFen', () => {
  it('accepts a full FEN and one without its last parts', () => {
    expect(checkFen(`  ${START_FEN} `)).toEqual({ fen: START_FEN });
    expect(checkFen('4k3/8/8/8/8/8/8/4K3 b')).toEqual({
      fen: '4k3/8/8/8/8/8/8/4K3 b - - 0 1',
    });
  });

  it.each([
    ['', 'Paste a FEN'],
    ['4k3/8/8/8/8/8/8/K3K3 w - - 0 1', 'two white kings'],
    ['8/8/8/8/8/8/8/4K3 w - - 0 1', 'no black king'],
    ['4k3/8/8/8/8/8/4K3 w - - 0 1', 'this has 7'],
    ['4k3/8/8/9/8/8/8/4K3 w - - 0 1', '“9” isn'],
    ['4k3/8/8/7/8/8/8/4K3 w - - 0 1', 'Rank 5 has 7 squares'],
    ['4k3/8/8/8/8/8/8/4KX2 w - - 0 1', '“X” isn'],
    ['4k3/8/8/8/8/8/8/P3K3 w - - 0 1', 'Pawns'],
    ['4k3/8/8/8/8/8/8/4RK2 w - - 0 1', 'in check'],
    ['4k3/8/8/8/8/8/8/4K3 x - - 0 1', 'side to move'],
    ['4k3/8/8/8/8/8/8/4K3 w zz - 0 1', "can't be read"],
  ])('%s', (fen, message) => {
    expect(checkFen(fen)).toHaveProperty(
      'error',
      expect.stringContaining(message),
    );
  });
});

describe('setting up a board', () => {
  const { placement } = setupFromFen(START_FEN);

  it('puts and clears pieces', () => {
    const moved = withPiece(withPiece(placement, 'e2', null), 'e4', 'P');
    expect(moved).toBe('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR');
    expect(pieceAt(moved, 'e4')).toBe('P');
    expect(pieceAt(moved, 'e2')).toBeNull();
  });

  it('drops castling rights the pieces no longer allow', () => {
    const noRook = withPiece(placement, 'h1', null);
    expect(possibleCastling(noRook)).toEqual(['Q', 'k', 'q']);
    expect(
      checkSetup({ placement: noRook, turn: 'b', castling: ['K', 'Q'] }),
    ).toEqual({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBN1 b Q - 0 1' });
  });
});
