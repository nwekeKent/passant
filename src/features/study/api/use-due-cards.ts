import { useLiveQuery } from 'dexie-react-hooks';

import {
  db,
  dueCards,
  findSources,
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
