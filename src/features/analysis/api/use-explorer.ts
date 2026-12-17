import { useQuery } from '@tanstack/react-query';

import { pathTo, type MoveTree, type NodeId } from '@/lib/chess/move-tree';
import { positionKey } from '@/lib/chess/position-key';
import { findOpening, loadOpenings } from '@/lib/review/openings';
import { lookupMasters } from '@/lib/services/lichess/explorer';

/** What masters played in a position. Asks nothing until `enabled`. */
export function useMasters(fen: string, enabled: boolean) {
  return useQuery({
    queryKey: ['explorer', 'masters', positionKey(fen)],
    queryFn: ({ signal }) => lookupMasters(fen, signal),
    enabled,
    // Positions seen before are on this device, so it may run offline.
    networkMode: 'always',
    refetchOnReconnect: true,
    staleTime: Infinity,
    retry: false,
  });
}

/** What the opening is called, from the last named position on the way. */
export function useOpeningName(
  tree: MoveTree,
  currentId: NodeId,
): string | undefined {
  const { data: openings } = useQuery({
    queryKey: ['openings'],
    queryFn: loadOpenings,
    networkMode: 'always',
    staleTime: Infinity,
  });
  if (!openings) return undefined;
  const fens = pathTo(tree, currentId).map(({ fenAfter }) => fenAfter);
  return findOpening([tree.startFen, ...fens], openings).opening;
}
