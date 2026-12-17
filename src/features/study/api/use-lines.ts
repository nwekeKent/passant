import { useMutation, useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';

import { movesToTree } from '@/lib/chess/line';
import { mainLine, type MoveNode } from '@/lib/chess/move-tree';
import {
  addLines,
  db,
  linesOfCard,
  placeInLine,
  removeLine,
  type Card,
  type Line,
  type NewLine,
} from '@/lib/db';
import { loadGuides, loadNamedLines } from '@/lib/openings/catalog';

export const openingKeys = {
  guides: ['study', 'guides'] as const,
  namedLines: ['study', 'named-lines'] as const,
};

// Both come with the app, so they mustn't wait for a connection.
const onDevice = { networkMode: 'always', staleTime: Infinity } as const;

export const useGuides = () =>
  useQuery({
    queryKey: openingKeys.guides,
    queryFn: loadGuides,
    ...onDevice,
  });

/** Every named opening line. Asked for only on the screens that list them. */
export const useNamedLines = () =>
  useQuery({
    queryKey: openingKeys.namedLines,
    queryFn: loadNamedLines,
    ...onDevice,
  });

/** The lines you're learning, newest first. Undefined while loading. */
export function useLines(): Line[] | undefined {
  return useLiveQuery(() => db.lines.orderBy('id').reverse().toArray(), []);
}

/** One of them. Null if it's gone; undefined while loading. */
export function useLearnedLine(id: number): Line | null | undefined {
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
    const place = first ? placeInLine(first, card.positionKey) : 0;
    const moves = first?.moves.slice(0, place) ?? [];
    return { card, lines, before: mainLine(movesToTree(moves)) };
  }, [card]);
}
