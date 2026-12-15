import { useMutation } from '@tanstack/react-query';

import type { MoveTree } from '@/lib/chess/move-tree';
import type { PgnGame } from '@/lib/chess/pgn';
import { db, savePgnGames } from '@/lib/db';

// Both only touch this device, so they must not wait for a connection.

export function useSaveGames() {
  return useMutation({
    networkMode: 'always',
    mutationFn: (games: PgnGame[]) => savePgnGames(games),
  });
}

/** Save the player's variations. The imported PGN itself never changes. */
export function useSaveTree(gameId: number) {
  return useMutation({
    networkMode: 'always',
    // In order, so an earlier tree can't land on top of a later one.
    scope: { id: `game-tree-${gameId}` },
    mutationFn: (tree: MoveTree) =>
      db.games
        .where('id')
        .equals(gameId)
        .modify((game) => {
          game.tree = tree;
        }),
  });
}
