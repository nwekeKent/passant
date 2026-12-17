import { useQuery } from '@tanstack/react-query';

import type { MoveNode } from '@/lib/chess/move-tree';
import { findOpening, loadOpenings } from '@/lib/review/openings';

const openingNameKeys = { all: ['opening-names'] as const };

/** What some moves are called, from the last named position on the way. */
export function useOpeningName(
  startFen: string,
  moves: MoveNode[],
): string | undefined {
  const { data: openings } = useQuery({
    queryKey: openingNameKeys.all,
    queryFn: loadOpenings,
    // It comes with the app, so it mustn't wait for a connection.
    networkMode: 'always',
    staleTime: Infinity,
  });
  if (!openings) return undefined;
  const fens = moves.map(({ fenAfter }) => fenAfter);
  return findOpening([startFen, ...fens], openings).opening;
}
