import { positionKey } from './position-key';
import {
  fromFen,
  gameEnd,
  legalMoves,
  play,
  playUci,
  START_FEN,
  toFen,
  type Pos,
} from './position';

function playAll(moves: string[], fen = START_FEN): Pos {
  return moves.reduce((pos, san) => {
    const result = play(pos, san);
    if ('error' in result) throw new Error(result.error);
    return result.pos;
  }, fromFen(fen));
}

describe('position', () => {
  it('plays a legal move without changing the original position', () => {
    const start = fromFen(START_FEN);
    expect(play(start, 'Nf3')).toMatchObject({ uci: 'g1f3', san: 'Nf3' });
    expect(toFen(start)).toBe(START_FEN);
  });

  it('refuses illegal, ambiguous and unreadable moves', () => {
    const start = fromFen(START_FEN);
    expect(play(start, 'e5')).toHaveProperty('error');
    expect(play(start, 'hello')).toHaveProperty('error');
    expect(playUci(start, 'e2e5')).toHaveProperty('error');
    expect(playUci(start, 'zz')).toHaveProperty('error');
    const twoRooks = fromFen('4k3/8/8/8/8/8/4K3/R6R w - - 0 1');
    expect(play(twoRooks, 'Rd1')).toHaveProperty('error');
  });

  it('writes castling as standard UCI and reads both forms', () => {
    const pos = fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(play(pos, 'O-O')).toMatchObject({ uci: 'e1g1' });
    expect(playUci(pos, 'e1h1')).toMatchObject({ uci: 'e1g1', san: 'O-O' });
    expect(playUci(pos, 'e1c1')).toMatchObject({ uci: 'e1c1', san: 'O-O-O' });
  });

  it('needs a promotion piece, and lists all four', () => {
    const pos = fromFen('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    expect(playUci(pos, 'a7a8')).toHaveProperty('error');
    expect(playUci(pos, 'a7a8n')).toMatchObject({ san: 'a8=N' });
    expect(legalMoves(pos).filter((m) => m.uci.startsWith('a7'))).toHaveLength(
      4,
    );
  });

  it('knows 20 first moves and the ends of a game', () => {
    expect(legalMoves(fromFen(START_FEN))).toHaveLength(20);
    expect(gameEnd(playAll(['f3', 'e5', 'g4', 'Qh4#']))).toBe('checkmate');
    expect(gameEnd(fromFen('7k/5Q2/8/8/8/8/8/K7 b - - 0 1'))).toBe('stalemate');
    expect(gameEnd(fromFen(START_FEN))).toBeUndefined();
  });

  it('throws on impossible positions', () => {
    expect(() => fromFen('nonsense')).toThrow('Not a legal position');
    expect(() => fromFen('8/8/8/8/8/8/8/K7 w - - 0 1')).toThrow();
  });
});

describe('positionKey', () => {
  it('is the same for two move orders', () => {
    const a = playAll(['Nf3', 'Nf6', 'c4', 'g6']);
    const b = playAll(['c4', 'g6', 'Nf3', 'Nf6']);
    expect(toFen(a)).not.toBe(toFen(b));
    expect(positionKey(a)).toBe(positionKey(b));
  });

  it('drops move counters', () => {
    expect(positionKey(START_FEN)).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
    );
  });

  it('keeps the en passant square only when a capture is legal', () => {
    expect(
      positionKey(
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
      ),
    ).toMatch(/ -$/);
    expect(positionKey(playAll(['e4', 'a6', 'e5', 'd5']))).toMatch(/ d6$/);
  });

  it('separates side to move and castling rights', () => {
    const key = (tail: string) => positionKey(`4k3/8/8/8/8/8/8/4K2R ${tail}`);
    expect(key('w K - 0 1')).not.toBe(key('b K - 0 1'));
    expect(key('w K - 0 1')).not.toBe(key('w - - 0 1'));
  });
});
