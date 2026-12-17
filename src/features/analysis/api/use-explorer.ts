import { useQuery } from '@tanstack/react-query';

import { positionKey } from '@/lib/chess/position-key';
import { lookupMasters } from '@/lib/services/lichess/explorer';

export const explorerKeys = {
  masters: (key: string) => ['explorer', 'masters', key] as const,
};

/** What masters played in a position. Asks nothing until `enabled`. */
export function useMasters(fen: string, enabled: boolean) {
  return useQuery({
    queryKey: explorerKeys.masters(positionKey(fen)),
    queryFn: ({ signal }) => lookupMasters(fen, signal),
    enabled,
    // Positions seen before are on this device, so it may run offline.
    networkMode: 'always',
    refetchOnReconnect: true,
    staleTime: Infinity,
    retry: false,
  });
}
