import { endOfDay, startOfDay } from '@/lib/study/day';

import { db as defaultDb, type PassantDB } from './schema';
import type { Card } from './types';

/**
 * Cards due by the end of today, most overdue first. With a daily limit, only
 * as many as are left of it: what's been reviewed today counts.
 */
export async function dueCards(
  limit = 0,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<Card[]> {
  const due = await db.cards
    .where('due')
    .belowOrEqual(endOfDay(now))
    .sortBy('due');
  if (!limit) return due;
  const done = await db.reviews
    .where('reviewedAt')
    .between(startOfDay(now), endOfDay(now), true, true)
    .count();
  return due.slice(0, Math.max(0, limit - done));
}
