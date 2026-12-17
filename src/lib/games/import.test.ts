import 'fake-indexeddb/auto';

import { listGames, savePgnGames } from '@/lib/db/games';
import { exportData } from '@/lib/db/export';
import { importData, parseExportFile } from '@/lib/db/import';
import { countGames, listPlayers, removePlayer } from '@/lib/db/players';
import { PassantDB } from '@/lib/db/schema';
import { parsePgn } from '@/lib/chess/pgn';
import type { GamesQuery, streamGames } from '@/lib/services/lichess/games';

import { lichessLine } from './fixtures';
import { importGames, joinRanges, type ImportPlan } from './import';
import { readLichessGames } from './read';

let n = 0;
const freshDb = () => new PassantDB(`import-test-${n++}`);

const DAY = 86_400_000;
const START = Date.UTC(2026, 0, 1);
type Played = { id: string; at: number; line: string };
const played = (
  day: number,
  more: Partial<Parameters<typeof lichessLine>[0]> = {},
): Played => {
  const game = { id: `g${day}`, at: START + day * DAY, ...more };
  return { id: game.id, at: game.at, line: lichessLine(game) };
};

/** Answers like Lichess, optionally breaking after some games. */
function lichess(games: Played[], breakAfter = Infinity) {
  const asked: GamesQuery[] = [];
  const stream = (async (query, onLine) => {
    asked.push(query);
    const { since = 0, until = Infinity, max, oldestFirst } = query;
    const found = games
      .filter((game) => game.at >= since && game.at <= until)
      .sort((a, b) => (oldestFirst ? a.at - b.at : b.at - a.at))
      .slice(0, max);
    for (const [i, { line }] of found.entries()) {
      if (i === breakAfter) throw new Error('lost');
      await onLine(line);
    }
  }) as typeof streamGames;
  return { stream, asked };
}

const read = async (lines: string[]) => readLichessGames(lines);
const plan = (more: Partial<ImportPlan> = {}): ImportPlan => ({
  name: 'kent',
  isMe: true,
  speeds: ['blitz'],
  kind: 'latest',
  ...more,
});
const ids = async (db: PassantDB) =>
  (await db.games.toArray()).map((game) => game.sourceId).sort();

describe('readLichessGames', () => {
  it('keeps the moves, positions, players and speed', () => {
    const { games, names } = readLichessGames([
      lichessLine({ id: 'a', at: START, speed: 'ultraBullet' }),
    ]);
    expect(games[0]).toMatchObject({
      source: 'lichess',
      sourceId: 'a',
      playedAt: START,
      players: ['lichess:kent', 'lichess:rival'],
      speed: 'bullet',
      moves: 'e4 c5 Nf3',
    });
    expect(games[0].positionKeys).toHaveLength(4);
    expect(names['lichess:kent']).toBe('Kent');
  });

  it('counts what it leaves out', () => {
    const { games, skipped, times } = readLichessGames([
      lichessLine({ id: 'a', at: 1, variant: 'chess960' }),
      lichessLine({ id: 'b', at: 2, moves: '' }),
      lichessLine({ id: 'c', at: 3, moves: 'e4 Ke4' }),
      '{"id":"d"',
    ]);
    expect(games).toEqual([]);
    expect(skipped).toEqual({ variants: 1, empty: 1, unreadable: 2 });
    expect(times).toEqual([1, 2, 3]);
  });

  it('lists a repeated position each time, so keys line up with moves', () => {
    const moves = 'Nf3 Nf6 Ng1 Ng8 e4';
    const [game] = readLichessGames([
      lichessLine({ id: 'a', at: 1, moves }),
    ]).games;
    expect(game.positionKeys).toHaveLength(6);
    expect(game.positionKeys[4]).toBe(game.positionKeys[0]);
  });
});

describe('importGames', () => {
  const games = [1, 2, 3, 4, 5, 6].map((day) => played(day));

  it('takes the latest, then older ones until there are none', async () => {
    const db = freshDb();
    const { stream } = lichess(games);
    const first = await importGames(plan({ max: 4 }), { stream, read, db });
    expect(first).toMatchObject({ received: 4, added: 4 });
    expect(await ids(db)).toEqual(['g3', 'g4', 'g5', 'g6']);
    expect((await listPlayers(db))[0]).toMatchObject({
      name: 'Kent',
      oldest: games[2].at,
      newest: games[5].at,
      complete: false,
    });
    await importGames(plan({ kind: 'older', max: 4 }), { stream, read, db });
    expect(await ids(db)).toHaveLength(6);
    expect((await listPlayers(db))[0].complete).toBe(true);
  });

  it('fetches only new games, and adds none twice', async () => {
    const db = freshDb();
    await importGames(plan(), { ...lichess(games), read, db });
    const { stream, asked } = lichess([...games, played(9), played(10)]);
    const again = await importGames(plan({ kind: 'new' }), {
      stream,
      read,
      db,
    });
    expect(again.added).toBe(2);
    expect(asked[0].since).toBe(games[5].at - DAY / 4);
    expect(await ids(db)).toHaveLength(8);
  });

  it('leaves no gap when fetching new games breaks off', async () => {
    const db = freshDb();
    await importGames(plan(), { ...lichess(games), read, db });
    const all = [...games, ...[7, 8, 9, 10].map((day) => played(day))];
    await expect(
      importGames(plan({ kind: 'new' }), { ...lichess(all, 3), read, db }),
    ).rejects.toThrow('lost');
    expect(await ids(db)).toHaveLength(8);
    await importGames(plan({ kind: 'new' }), { ...lichess(all), read, db });
    expect(await ids(db)).toHaveLength(10);
  });

  it('keeps what arrived when the first import breaks off', async () => {
    const db = freshDb();
    await expect(
      importGames(plan(), { ...lichess(games, 2), read, db }),
    ).rejects.toThrow('lost');
    expect(await ids(db)).toEqual(['g5', 'g6']);
    await importGames(plan({ kind: 'older' }), { ...lichess(games), read, db });
    expect(await ids(db)).toHaveLength(6);
  });

  it('starts over when the speeds change', async () => {
    const db = freshDb();
    await importGames(plan(), { ...lichess(games), read, db });
    const { stream, asked } = lichess(games);
    const speeds: ImportPlan['speeds'] = ['blitz', 'rapid'];
    await importGames(plan({ kind: 'new', speeds }), { stream, read, db });
    expect(asked[0]).toEqual({ name: 'kent', speeds, max: undefined });
    expect(await ids(db)).toHaveLength(6);
  });

  it('remembers someone with no games yet', async () => {
    const db = freshDb();
    await importGames(plan(), { ...lichess([]), read, db });
    const [player] = await listPlayers(db);
    expect(player).toMatchObject({ id: 'lichess:kent', complete: true });
    expect(player.newest).toBeUndefined();
  });

  it('shares a game between two players, and keeps it for the other', async () => {
    const db = freshDb();
    const others = [played(1), played(2, { black: 'Someone' })];
    await importGames(plan(), { ...lichess(others), read, db });
    await importGames(plan({ name: 'Rival', isMe: false }), {
      ...lichess([others[0]]),
      read,
      db,
    });
    expect(await db.games.count()).toBe(2);
    expect((await listPlayers(db)).map((p) => p.name)).toEqual([
      'Kent',
      'Rival',
    ]);
    await removePlayer('lichess:kent', { games: true }, db);
    expect(await ids(db)).toEqual(['g1']);
    await removePlayer('lichess:rival', { games: false }, db);
    expect(await countGames('lichess:rival', db)).toBe(1);
  });

  it('comes through an export and import', async () => {
    const db = freshDb();
    await importGames(plan(), { ...lichess(games), read, db });
    const file = parseExportFile(JSON.stringify(await exportData(db)));
    const other = freshDb();
    await importData(other, file);
    expect(await listPlayers(other)).toEqual(await listPlayers(db));
    expect(await countGames('lichess:kent', other)).toBe(6);
  });
});

describe('joinRanges', () => {
  it('joins only ranges that meet', () => {
    const before = { oldest: 10, newest: 20, complete: true };
    const run = { oldest: 15, newest: 30 };
    expect(joinRanges(run, before)).toEqual({ ...before, newest: 30 });
    const apart = { oldest: 25, newest: 30 };
    expect(joinRanges(apart, before)).toEqual(apart);
  });
});

describe('listGames', () => {
  it('sorts by date, then undated games, and filters', async () => {
    const db = freshDb();
    await savePgnGames(parsePgn('1. d4 *'), db);
    await savePgnGames(parsePgn('[Date "2026.01.04"]\n\n1. c4 *'), db);
    const some = [played(1), played(5)];
    await importGames(plan(), { ...lichess(some), read, db });
    const list = async (...args: [Parameters<typeof listGames>[0], number]) => {
      const { games: found, total } = await listGames(...args, db);
      return [total, found.map((game) => game.moves ?? game.headers.Date)];
    };
    expect(await list({}, 3)).toEqual([
      4,
      ['e4 c5 Nf3', '2026.01.04', 'e4 c5 Nf3'],
    ]);
    expect((await list({ pasted: true }, 9))[0]).toBe(2);
    expect((await list({ player: 'lichess:rival' }, 9))[0]).toBe(2);
  });
});
