import { useLiveQuery } from 'dexie-react-hooks';

import { db, type Game } from '@/lib/db';

/** Saved games, newest first. Undefined while loading. */
export function useGames(): Game[] | undefined {
  return useLiveQuery(() => db.games.orderBy('id').reverse().toArray(), []);
}

/** One game: undefined while loading, null if there's no such game. */
export function useGame(id: number): Game | null | undefined {
  return useLiveQuery(
    async () =>
      (Number.isInteger(id) ? await db.games.get(id) : undefined) ?? null,
    [id],
  );
}
