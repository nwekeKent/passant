import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { reportInWorker } from '@/lib/games/client';
import type { ReportQuery } from '@/lib/games/load-repertoire';

export const gameKeys = {
  report: (query: ReportQuery, games: number) =>
    ['games', 'report', query, games] as const,
};

/** What happened in the players' games from one position. */
export function useReport(query: ReportQuery, games: number) {
  return useQuery({
    // The number of games changes when some are imported or deleted.
    queryKey: gameKeys.report(query, games),
    queryFn: () => reportInWorker(query),
    // Only reads this device, so it mustn't wait for a connection.
    networkMode: 'always',
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
}
