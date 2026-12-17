import { mainLine, type MoveNode, type MoveTree } from '@/lib/chess/move-tree';
import { parsePgn, toPgn, type PgnGame } from '@/lib/chess/pgn';
import { positionKey } from '@/lib/chess/position-key';

import { db as defaultDb, type PassantDB } from './schema';
import type { Game, GameReview, New } from './types';

/** cyrb53: a small, stable 53-bit hash. Identifies a pasted game, no more. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a =
    Math.imul(a ^ (a >>> 16), 2246822507) ^
    Math.imul(b ^ (b >>> 13), 3266489909);
  b =
    Math.imul(b ^ (b >>> 16), 2246822507) ^
    Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** "2024.01.31" → a timestamp. Partly unknown dates ("2024.??.??") → none. */
export function parsePgnDate(date: string | undefined): number | undefined {
  const match = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(date ?? '');
  if (!match) return undefined;
  const time = Date.UTC(+match[1], +match[2] - 1, +match[3]);
  return Number.isNaN(time) ? undefined : time;
}

/** The key after each main-line move, with the starting position's first. */
export function mainLineKeys(tree: MoveTree): string[] {
  const fens = [tree.startFen, ...mainLine(tree).map((n) => n.fenAfter)];
  return fens.map(positionKey);
}

function toRecord({ headers, tree }: PgnGame): New<Game> {
  const pgn = toPgn(tree, headers);
  return {
    source: 'pgn',
    sourceId: hash(pgn),
    pgn,
    tree,
    headers,
    playedAt: parsePgnDate(headers.UTCDate ?? headers.Date),
    positionKeys: mainLineKeys(tree),
  };
}

export type SavedGames = {
  /** Game ids in the order given, whether new or already there. */
  ids: number[];
  added: number;
};

/** Save pasted games. One that's already saved is reused, not duplicated. */
export async function savePgnGames(
  games: PgnGame[],
  db: PassantDB = defaultDb,
): Promise<SavedGames> {
  if (games.some((game) => game.problems.length > 0)) {
    throw new Error('A game with unreadable moves cannot be saved');
  }
  const records = games.map(toRecord);
  return db.transaction('rw', db.games, async () => {
    const ids: number[] = [];
    let added = 0;
    for (const record of records) {
      const existing = await db.games
        .where('[source+sourceId]')
        .equals([record.source, record.sourceId])
        .first();
      if (existing) ids.push(existing.id);
      else {
        ids.push(await db.games.add(record as Game));
        added++;
      }
    }
    return { ids, added };
  });
}

/** The game's moves with the player's variations, or as imported. */
export function treeOf(game: Game): MoveTree {
  return game.tree ?? parsePgn(game.pgn)[0].tree;
}

/** The moves that were played, without any added at the end. */
export function givenMoves(tree: MoveTree): MoveNode[] {
  const moves = mainLine(tree);
  const added = moves.findIndex((node) => node.source === 'user');
  return added === -1 ? moves : moves.slice(0, added);
}

export async function saveReview(
  gameId: number,
  review: GameReview,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.games
    .where('id')
    .equals(gameId)
    .modify((game) => {
      game.review = review;
    });
}

export type GameFilter = {
  /** A `Player.id`. */
  player?: string;
  /** Only games pasted in. */
  pasted?: boolean;
};

/**
 * The most recent games and how many there are. Reads only keys until it knows
 * which to load, so it stays quick with thousands.
 */
export async function listGames(
  { player, pasted }: GameFilter,
  limit: number,
  db: PassantDB = defaultDb,
): Promise<{ games: Game[]; total: number }> {
  const matching = await (
    player
      ? db.games.where('players').equals(player)
      : pasted
        ? db.games.where('source').equals('pgn')
        : db.games.toCollection()
  ).primaryKeys();
  const left = new Set(matching);
  const ids: number[] = [];
  for (const id of await db.games.orderBy('playedAt').reverse().primaryKeys()) {
    if (left.delete(id)) ids.push(id);
  }
  // No date: after the rest, the last added first.
  ids.push(...[...left].sort((a, b) => b - a));
  const games = await db.games.bulkGet(ids.slice(0, limit));
  return { games: games.filter((game) => !!game), total: ids.length };
}
