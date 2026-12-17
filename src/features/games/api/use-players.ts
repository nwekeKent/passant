import { useMutation } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';

import { countGames, listPlayers, removePlayer, type Player } from '@/lib/db';

export type PlayerWithCount = Player & { games: number };

/** Saved players with how many of their games are here. */
export function usePlayers(): PlayerWithCount[] | undefined {
  return useLiveQuery(async () =>
    Promise.all(
      (await listPlayers()).map(async (player) => ({
        ...player,
        games: await countGames(player.id),
      })),
    ),
  );
}

export function useRemovePlayer() {
  return useMutation({
    // Only touches this device, so it mustn't wait for a connection.
    networkMode: 'always',
    mutationFn: ({ id, games }: { id: string; games: boolean }) =>
      removePlayer(id, { games }),
  });
}
