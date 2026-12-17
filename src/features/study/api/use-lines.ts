import { useMutation, useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';

import { lineToTree } from '@/lib/chess/line';
import { mainLine, type MoveNode } from '@/lib/chess/move-tree';
import {
  addLines,
  db,
  linesOfCard,
  removeLine,
  type Card,
  type Line,
  type NewLine,
} from '@/lib/db';
import { findOpening, loadOpenings } from '@/lib/review/openings';
import { loadGuides, loadNamedLines } from '@/lib/openings/catalog';

// Both come with the app, so they mustn't wait for a connection.
const onDevice = { networkMode: 'always', staleTime: Infinity } as const;

export const useGuides = () =>
  useQuery({
    queryKey: ['study', 'guides'],
    queryFn: loadGuides,
    ...onDevice,
  });

/** Every named opening line. Asked for only on the screens that list them. */
export const useNamedLines = () =>
  useQuery({
    queryKey: ['study', 'named-lines'],
    queryFn: loadNamedLines,
    ...onDevice,
  });

/** The lines you're learning, newest first. Undefined while loading. */
export function useLines(): Line[] | undefined {
  return useLiveQuery(() => db.lines.orderBy('id').reverse().toArray(), []);
}

/** One of them. Null if it's gone; undefined while loading. */
export function useLine(id: number): Line | null | undefined {
  return useLiveQuery(async () => (await db.lines.get(id)) ?? null, [id]);
}

export const useAddLines = () =>
  useMutation({
    networkMode: 'always',
    mutationFn: (lines: NewLine[]) => addLines(lines),
  });

export const useRemoveLine = () =>
  useMutation({
    networkMode: 'always',
    mutationFn: (id: number) => removeLine(id),
  });

/** What a line is called, from the last named position on the way. */
export function useNameOfLine(moves: string[]): string | undefined {
  const { data: openings } = useQuery({
    // The explorer's own key: it's one file.
    queryKey: ['openings'],
    queryFn: loadOpenings,
    ...onDevice,
  });
  if (!openings) return undefined;
  const tree = lineToTree(moves.join('_'));
  const fens = mainLine(tree).map(({ fenAfter }) => fenAfter);
  return findOpening([tree.startFen, ...fens], openings).opening;
}

export type CardLinesData = {
  card: Card;
  lines: Line[];
  /** The moves to the card's position, by the first of the lines. */
  before: MoveNode[];
};

/** Where an opening card belongs. Undefined while loading, or for others. */
export function useCardLines(card: Card): CardLinesData | undefined {
  return useLiveQuery(async () => {
    if (card.kind !== 'opening') return undefined;
    const lines = await linesOfCard(card);
    const [first] = lines;
    const ply = first?.positionKeys.indexOf(card.positionKey) ?? 0;
    const moves = first?.moves.slice(0, ply) ?? [];
    return { card, lines, before: mainLine(lineToTree(moves.join('_'))) };
  }, [card]);
}
