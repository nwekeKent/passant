import { useLiveQuery } from 'dexie-react-hooks';

import { db, listGames, type Game, type GameFilter } from '@/lib/db';

/** The most recent games and how many there are. Undefined while loading. */
export function useGames(
  { player, pasted }: GameFilter,
  limit: number,
): { games: Game[]; total: number } | undefined {
  return useLiveQuery(
    () => listGames({ player, pasted }, limit),
    [player, pasted, limit],
  );
}

/** Undefined while loading. */
export function useGameCounts(): { all: number; pasted: number } | undefined {
  return useLiveQuery(async () => ({
    all: await db.games.count(),
    pasted: await db.games.where('source').equals('pgn').count(),
  }));
}

/** One game: undefined while loading, null if there's no such game. */
export function useGame(id: number): Game | null | undefined {
  return useLiveQuery(
    async () =>
      (Number.isInteger(id) ? await db.games.get(id) : undefined) ?? null,
    [id],
  );
}
