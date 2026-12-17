import { START_FEN } from '@/lib/chess/position';

import { engineArrows } from './arrows';

const line = (rank: number, ...pv: string[]) => ({
  rank,
  depth: 10,
  score: { cp: 0 },
  pv,
});

describe('engineArrows', () => {
  it('draws as many as asked for, the best one boldest', () => {
    const lines = ['e2e4', 'd2d4', 'g1f3', 'c2c4'].map((m, i) =>
      line(i + 1, m),
    );
    expect(engineArrows(START_FEN, lines, 3)).toEqual([
      { orig: 'e2', dest: 'e4', brush: 'engine1', label: { text: '1' } },
      { orig: 'd2', dest: 'd4', brush: 'engine2', label: { text: '2' } },
      { orig: 'g1', dest: 'f3', brush: 'engine3', label: { text: '3' } },
    ]);
    expect(engineArrows(START_FEN, lines, 0)).toEqual([]);
  });

  it('leaves out moves that are not legal here', () => {
    const lines = [line(1, 'e2e5'), line(2, 'd2d4'), line(3)];
    expect(engineArrows(START_FEN, lines, 3)).toMatchObject([
      { orig: 'd2', label: { text: '2' } },
    ]);
  });

  it('draws one arrow for two promotions on the same squares', () => {
    const fen = '8/P6k/8/8/8/8/8/K7 w - - 0 1';
    const lines = [line(1, 'a7a8q'), line(2, 'a7a8r')];
    expect(engineArrows(fen, lines, 2)).toHaveLength(1);
  });
});
