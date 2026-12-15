import { useLiveQuery } from 'dexie-react-hooks';

import { positionKey } from '@/lib/chess/position-key';
import { db, type Note } from '@/lib/db';

/** Notes on this position from any book or game. Undefined while loading. */
export function usePositionNotes(fen: string): Note[] | undefined {
  const key = positionKey(fen);
  return useLiveQuery(
    () => db.notes.where('positionKey').equals(key).toArray(),
    [key],
  );
}
