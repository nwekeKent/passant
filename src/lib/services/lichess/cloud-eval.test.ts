import 'fake-indexeddb/auto';

import { START_FEN } from '@/lib/chess/position';
import { db } from '@/lib/db';

import { fetchCloudEval, lookupCloudEval, parseCloudEval } from './cloud-eval';

const BODY = {
  fen: START_FEN,
  depth: 55,
  pvs: [
    { moves: 'e2e4 e7e5', cp: 18 },
    { moves: 'd2d4', mate: -2 },
  ],
};
const answer = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('cloud eval', () => {
  beforeEach(() => db.cache.clear());

  it('reads lines and rejects odd shapes', () => {
    expect(parseCloudEval(BODY)).toEqual([
      { rank: 1, depth: 55, score: { cp: 18 }, pv: ['e2e4', 'e7e5'] },
      { rank: 2, depth: 55, score: { mate: -2 }, pv: ['d2d4'] },
    ]);
    expect(parseCloudEval(null)).toBeNull();
    expect(parseCloudEval({ depth: 3, pvs: [{ moves: 'e2e4' }] })).toBeNull();
  });

  it('is null for unknown positions and throws on server errors', async () => {
    expect(
      await fetchCloudEval(START_FEN, 2, undefined, answer({}, 404)),
    ).toBeNull();
    await expect(
      fetchCloudEval(START_FEN, 2, undefined, answer({}, 500)),
    ).rejects.toThrow('500');
  });

  it('asks once, then answers from the cache, misses included', async () => {
    const found = answer(BODY);
    await lookupCloudEval(START_FEN, 2, undefined, found);
    expect(await lookupCloudEval(START_FEN, 2, undefined, found)).toHaveLength(
      2,
    );
    expect(found).toHaveBeenCalledTimes(1);

    const missing = answer({}, 404);
    const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
    await lookupCloudEval(fen, 2, undefined, missing);
    expect(await lookupCloudEval(fen, 2, undefined, missing)).toBeNull();
    expect(missing).toHaveBeenCalledTimes(1);
  });
});
