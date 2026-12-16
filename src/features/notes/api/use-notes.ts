import { useLiveQuery } from 'dexie-react-hooks';

import { positionKey } from '@/lib/chess/position-key';
import {
  db,
  findSources,
  noteCard,
  type Card,
  type NoteWithSource,
} from '@/lib/db';

/** Every note, newest first. Undefined while loading. */
export function useNotes(): NoteWithSource[] | undefined {
  return useLiveQuery(async () =>
    findSources(await db.notes.orderBy('updatedAt').reverse().toArray()),
  );
}

/** Notes on this position, from any book or game. */
export function usePositionNotes(fen: string): NoteWithSource[] | undefined {
  const key = positionKey(fen);
  const found = useLiveQuery(
    async () => ({
      key,
      notes: await findSources(
        await db.notes.where('positionKey').equals(key).toArray(),
      ),
    }),
    [key],
  );
  // Until the new position's notes arrive, don't show the last one's.
  return found?.key === key ? found.notes : undefined;
}

/** Tags in use, for suggestions. */
export function useTagNames(): string[] {
  return (
    (useLiveQuery(() => db.notes.orderBy('tags').uniqueKeys()) as
      | string[]
      | undefined) ?? []
  );
}

/** A note's practice card. Null if it has none; undefined while loading. */
export function useNoteCard(
  noteId: number | undefined,
): Card | null | undefined {
  return useLiveQuery(
    async () => (noteId && (await noteCard(noteId))) || null,
    [noteId],
  );
}
