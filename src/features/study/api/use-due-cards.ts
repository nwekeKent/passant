import { useLiveQuery } from 'dexie-react-hooks';

import { db, findSources, type Card, type NoteWithSource } from '@/lib/db';
import { endOfDay } from '@/lib/study/scheduler';

const dueToday = () => db.cards.where('due').belowOrEqual(endOfDay(Date.now()));

/** Cards due by the end of today. 0 while loading. */
export function useStudyDueCount(): number {
  return useLiveQuery(() => dueToday().count(), []) ?? 0;
}

/** The same cards, most overdue first. Undefined while loading. */
export function useDueCards(): Card[] | undefined {
  return useLiveQuery(() => dueToday().sortBy('due'), []);
}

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
