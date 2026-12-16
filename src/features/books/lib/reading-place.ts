import type { MoveNode } from '@/lib/chess/move-tree';

import type { FoundExample } from '../hooks/use-section';

/** Where reading has got to, and what it mustn't show yet. */
export type ReadingPlace = {
  example: FoundExample;
  currentId: string | null;
  played: ReadonlySet<string>;
  /** The move to guess: everything after it stays out of sight. */
  hidden?: MoveNode;
};

/** The part of an example that guessing keeps hidden, as offsets. */
export function hiddenRange(
  place: ReadingPlace | undefined,
): { from: number; to: number } | undefined {
  if (!place?.hidden) return undefined;
  const { example, hidden, currentId } = place;
  const { tokens } = example;
  let index = tokens.findIndex((t) => t.nodeId === hidden.id);
  if (index === -1) {
    // Added from elsewhere. Hide from the move before it.
    index = tokens.findIndex((t) => t.nodeId === currentId) + 1;
  } else if (tokens[index - 1]?.status === 'number') index--;
  const from = tokens[index]?.start ?? example.end;
  return { from, to: example.end };
}
