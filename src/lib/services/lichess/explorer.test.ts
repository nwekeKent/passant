import 'fake-indexeddb/auto';

import { START_FEN } from '@/lib/chess/position';
import { db } from '@/lib/db';
import { createQueue } from '@/lib/services/queue';

import { fetchMasters, lookupMasters, parseMasters } from './explorer';

const results = { white: 3, draws: 4, black: 3 };
const BODY = {
  ...results,
  moves: [
    { uci: 'e2e4', san: 'e4', averageRating: 2400, ...results },
    { uci: 'e2e5', san: 'e5', averageRating: 2400, ...results },
    { uci: 'd2d4', san: 'nonsense', ...results },
  ],
  topGames: [
    {
      id: 'emJfmbkC',
      winner: 'white',
      white: { name: 'One' },
      black: { name: 'Two' },
      year: 2021,
    },
    { id: '../evil', white: { name: 'One' }, black: { name: 'Two' } },
  ],
};
const answer = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('masters explorer', () => {
  beforeEach(() => db.cache.clear());
  afterEach(() => vi.restoreAllMocks());

  it('keeps legal moves, counts the others and checks games', () => {
    expect(parseMasters(START_FEN, BODY)).toEqual({
      ...results,
      moves: [
        { san: 'e4', rating: 2400, ...results },
        { san: 'd4', ...results },
      ],
      topGames: [
        {
          id: 'emJfmbkC',
          white: 'One',
          black: 'Two',
          result: '1-0',
          year: 2021,
        },
      ],
      unreadable: 1,
    });
  });

  it("reads Lichess's way of writing castling", () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    const moves = [{ uci: 'e1h1', ...results }];
    expect(parseMasters(fen, { ...results, moves })?.moves[0].san).toBe('O-O');
  });

  it('rejects odd shapes', () => {
    expect(parseMasters(START_FEN, null)).toBeNull();
    expect(parseMasters(START_FEN, { moves: [] })).toBeNull();
    expect(
      parseMasters(START_FEN, { ...results, moves: [null] }),
    ).toMatchObject({ moves: [], unreadable: 1 });
  });

  it('sends the position without move counters', async () => {
    const send = answer(BODY);
    await fetchMasters(START_FEN.replace('0 1', '7 30'), undefined, send);
    const [url] = send.mock.calls[0] as unknown as [string];
    expect(new URL(url).searchParams.get('fen')).toBe(START_FEN);
  });

  it('says what went wrong', async () => {
    const ask = (status: number) =>
      fetchMasters(START_FEN, undefined, createQueue(answer(BODY, status)));
    await expect(ask(401)).rejects.toThrow('login');
    await expect(ask(429)).rejects.toThrow('slow down');
    await expect(ask(500)).rejects.toThrow('500');
  });

  it('asks once, and needs no connection for what it has', async () => {
    const send = answer(BODY);
    await lookupMasters(START_FEN, undefined, send, 0);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect((await lookupMasters(START_FEN)).moves).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(1);
    await db.cache.clear();
    await expect(lookupMasters(START_FEN)).rejects.toThrow('no connection');
  });

  it('asks nothing for a position already left', async () => {
    const send = answer(BODY);
    const abort = new AbortController();
    const asked = lookupMasters(START_FEN, abort.signal, send, 5);
    abort.abort();
    await expect(asked).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });
});
