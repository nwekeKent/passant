import { wrap, type Remote } from 'comlink';

import type { GamesApi } from './games.worker';
import type { ReportQuery } from './load-repertoire';
import type { ReadGames } from './read';
import type { PositionReport } from './repertoire';

let games: Remote<GamesApi> | undefined;

/** The worker starts on first use. */
function worker(): Remote<GamesApi> {
  games ??= wrap<GamesApi>(
    new Worker(new URL('./games.worker.ts', import.meta.url), {
      type: 'module',
      name: 'games',
    }),
  );
  return games;
}

/** `readLichessGames` off the main thread. */
export function readGamesInWorker(lines: string[]): Promise<ReadGames> {
  return worker().readLichessGames(lines);
}

/** What a player's games hold for one position, off the main thread. */
export function reportInWorker(query: ReportQuery): Promise<PositionReport> {
  return worker().reportPosition(query);
}
