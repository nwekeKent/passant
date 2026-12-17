import { countGames, playerId } from '@/lib/db/players';
import { db as defaultDb, type PassantDB } from '@/lib/db/schema';

import {
  reportPosition,
  type PositionReport,
  type RepertoireGame,
  type ReportFilter,
  type Side,
} from './repertoire';

export type ReportQuery = ReportFilter & {
  /** A `Player.id`. */
  player: string;
  /** The side the player has. */
  side: Side;
  /** Position key. */
  key: string;
};

/** Reads a player's games once, and again when there are more or fewer. */
export function createRepertoire(db: PassantDB = defaultDb) {
  let loaded: { key: string; games: Promise<RepertoireGame[]> } | undefined;

  async function load(player: string, side: Side) {
    const games: RepertoireGame[] = [];
    const header = side === 'white' ? 'White' : 'Black';
    await db.games
      .where('players')
      .equals(player)
      .each(({ id, positionKeys, headers, playedAt, speed, moves }) => {
        if (!moves || playerId(headers[header] ?? '') !== player) return;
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
    player,
    side,
    key,
    ...filter
  }: ReportQuery): Promise<PositionReport> {
    const cacheKey = `${player} ${side} ${await countGames(player, db)}`;
    if (loaded?.key !== cacheKey) {
      loaded = { key: cacheKey, games: load(player, side) };
    }
    return reportPosition(await loaded.games, side, key, filter);
  };
}
