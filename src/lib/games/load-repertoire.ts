import type { Side } from '@/lib/chess/position';
import { countGames, playerId } from '@/lib/db/players';
import { db as defaultDb, type PassantDB } from '@/lib/db/schema';

import {
  reportPosition,
  type PositionReport,
  type RepertoireGame,
  type ReportFilter,
} from './repertoire';

export type ReportQuery = ReportFilter & {
  /** `Player.id`s. More than one for someone with several accounts. */
  players: string[];
  /** The side they have. */
  side: Side;
  /** Position key. */
  key: string;
};

/** Reads the players' games once, and again when there are more or fewer. */
export function createRepertoire(db: PassantDB = defaultDb) {
  let loaded: { key: string; games: Promise<RepertoireGame[]> } | undefined;

  async function load(players: string[], side: Side) {
    const games: RepertoireGame[] = [];
    const header = side === 'white' ? 'White' : 'Black';
    await db.games
      .where('players')
      .anyOf(players)
      // One between two of them would come twice.
      .distinct()
      .each(({ id, positionKeys, headers, playedAt, speed, moves }) => {
        if (!moves || !players.includes(playerId(headers[header] ?? '')))
          return;
        games.push({
          id,
          positionKeys,
          headers,
          playedAt,
          speed,
          moves: moves.split(' '),
        });
      });
    return games;
  }

  return async function report({
    players,
    side,
    key,
    ...filter
  }: ReportQuery): Promise<PositionReport> {
    const counts = await Promise.all(players.map((id) => countGames(id, db)));
    const cacheKey = [side, ...players, ...counts].join(' ');
    if (loaded?.key !== cacheKey) {
      loaded = { key: cacheKey, games: load(players, side) };
    }
    return reportPosition(await loaded.games, side, key, filter);
  };
}
