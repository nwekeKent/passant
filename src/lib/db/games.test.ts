import 'fake-indexeddb/auto';

import { addMove } from '@/lib/chess/move-tree';
import { parsePgn } from '@/lib/chess/pgn';
import { positionKey } from '@/lib/chess/position-key';
import { START_FEN } from '@/lib/chess/position';

import { exportData } from './export';
import { mainLineKeys, parsePgnDate, savePgnGames, treeOf } from './games';
import { importData, parseExportFile } from './import';
import { PassantDB } from './schema';

let n = 0;
const freshDb = () => new PassantDB(`games-test-${n++}`);

const PGN = '[White "A"]\n[Date "2024.01.31"]\n\n1. e4 e5 (1... c5) 2. Nf3 *';

describe('savePgnGames', () => {
  it('saves a game once, however often it is pasted', async () => {
    const db = freshDb();
    const first = await savePgnGames(parsePgn(PGN), db);
    const again = await savePgnGames(parsePgn(`${PGN}\n\n1. d4 *`), db);
    expect(first).toEqual({ ids: [1], added: 1 });
    expect(again).toEqual({ ids: [1, 2], added: 1 });
    expect(await db.games.get(1)).toMatchObject({
      source: 'pgn',
      headers: { White: 'A' },
      playedAt: Date.UTC(2024, 0, 31),
    });
  });

  it('refuses games with problems', async () => {
    await expect(
      savePgnGames(parsePgn('1. e4 banana'), freshDb()),
    ).rejects.toThrow('unreadable');
  });

  it('indexes main-line positions only', async () => {
    const [{ tree }] = parsePgn(PGN);
    const keys = mainLineKeys(tree);
    expect(keys).toHaveLength(4);
    expect(keys[0]).toBe(positionKey(START_FEN));
  });

  it('keeps your variations through export and import', async () => {
    const db = freshDb();
    await savePgnGames(parsePgn(PGN), db);
    const game = (await db.games.get(1))!;
    const added = addMove(treeOf(game), null, { san: 'd4' }, 'user');
    if ('error' in added) throw new Error();
    await db.games.put({ ...game, tree: added.tree });

    const file = parseExportFile(JSON.stringify(await exportData(db)));
    const other = freshDb();
    await importData(other, file);
    const copy = (await other.games.toArray())[0];
    expect(treeOf(copy)).toEqual(added.tree);
    expect(copy.pgn).toBe(game.pgn);
  });
});

it('parsePgnDate ignores unknown dates', () => {
  expect(parsePgnDate('2024.??.??')).toBeUndefined();
  expect(parsePgnDate(undefined)).toBeUndefined();
});
