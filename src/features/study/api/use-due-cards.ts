import { useLiveQuery } from 'dexie-react-hooks';

import { gameTitle } from '@/lib/chess/game-info';
import { moveLabel, type MoveNode } from '@/lib/chess/move-tree';
import {
  db,
  dueCards,
  findSources,
  givenMoves,
  treeOf,
  type Card,
  type NoteWithSource,
} from '@/lib/db';
import { useSettingsStore } from '@/store/settings-store';

/** Cards to do today. 0 while loading. */
export function useStudyDueCount(): number {
  return useDueCards()?.length ?? 0;
}

/** The same cards, most overdue first. Undefined while loading. */
export function useDueCards(): Card[] | undefined {
  const limit = useSettingsStore((s) => s.dailyLimit);
  return useLiveQuery(() => dueCards(limit), [limit]);
}

/** The game a mistake came from, and where in it. Undefined without one. */
export function useCardGame(card: Card): CardGame | undefined {
  return useLiveQuery(async () => {
    if (card.kind !== 'blunder') return undefined;
    const game = await db.games.get(card.refId);
    if (!game) return undefined;
    const ply = game.positionKeys.indexOf(card.positionKey);
    const nodes = givenMoves(treeOf(game));
    const before = ply > 0 ? nodes[ply - 1] : undefined;
    return {
      id: game.id,
      title: gameTitle(game.headers),
      ply,
      before: before && { uci: before.uci, label: moveLabel(before) },
      played: ply >= 0 ? nodes[ply] : undefined,
    };
  }, [card]);
}

export type CardGame = {
  id: number;
  title: string;
  ply: number;
  /** The move that led to the position. */
  before?: { uci: string; label: string };
  /** The one that went wrong there. */
  played?: MoveNode;
};

/** The note a card came from. Null if it has none; undefined while loading. */
export function useCardNote(
  card: Card | undefined,
): NoteWithSource | null | undefined {
  const found = useLiveQuery(async () => {
    if (!card) return undefined;
    const note =
      card.kind === 'find-move' || card.kind === 'recall-note'
        ? await db.notes.get(card.refId)
        : undefined;
    return {
      cardId: card.id,
      note: note ? (await findSources([note]))[0] : null,
    };
  }, [card]);
  return found?.cardId === card?.id ? found?.note : undefined;
}
