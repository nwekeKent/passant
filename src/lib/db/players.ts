import { db as defaultDb, type PassantDB } from './schema';
import type { Game, New, Player, Speed } from './types';

export const SPEEDS: Speed[] = [
  'bullet',
  'blitz',
  'rapid',
  'classical',
  'correspondence',
];

// One entry each in `settings`, so exports carry them.
const PREFIX = 'player:';

export const playerId = (name: string) => `lichess:${name.toLowerCase()}`;

/** You first, then by name. */
export async function listPlayers(
  db: PassantDB = defaultDb,
): Promise<Player[]> {
  const entries = await db.settings.where('key').startsWith(PREFIX).toArray();
  return entries
    .map((entry) => entry.value as Player)
    .sort(
      (a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name),
    );
}

export async function getPlayer(
  id: string,
  db: PassantDB = defaultDb,
): Promise<Player | undefined> {
  return (await db.settings.get(PREFIX + id))?.value as Player | undefined;
}

export const countGames = (id: string, db: PassantDB = defaultDb) =>
  db.games.where('players').equals(id).count();

/**
 * Save some imported games with how far the import has come, together, so a
 * stop at any moment leaves no gap. Games already here are left alone.
 * Returns how many were new.
 */
export async function saveImported(
  games: New<Game>[],
  player: Player,
  db: PassantDB = defaultDb,
): Promise<number> {
  return db.transaction('rw', db.games, db.settings, async () => {
    const known = new Set(
      (
        await db.games
          .where('[source+sourceId]')
          .anyOf(games.map((game) => [game.source, game.sourceId]))
          .toArray()
      ).map((game) => game.sourceId),
    );
    const added = games.filter((game) => !known.has(game.sourceId));
    await db.games.bulkAdd(added as Game[]);
    await db.settings.put({ key: PREFIX + player.id, value: player });
    return added.length;
  });
}

/**
 * Forget a player, and their games too if asked. A game against someone else
 * who's still here stays. Notes always do.
 */
export async function removePlayer(
  id: string,
  { games }: { games: boolean },
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.transaction('rw', db.games, db.settings, async () => {
    await db.settings.delete(PREFIX + id);
    if (!games) return;
    const others = new Set((await listPlayers(db)).map((player) => player.id));
    await db.games
      .where('players')
      .equals(id)
      .filter((game) => !game.players?.some((player) => others.has(player)))
      .delete();
  });
}
