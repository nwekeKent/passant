import { useLiveQuery } from 'dexie-react-hooks';

import { db } from '@/lib/db';

/** End of the local day, so everything due "today" counts. */
export function endOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/** Cards due by the end of today. 0 while loading. */
export function useStudyDueCount(): number {
  return (
    useLiveQuery(
      () => db.cards.where('due').belowOrEqual(endOfDay(Date.now())).count(),
      [],
    ) ?? 0
  );
}
