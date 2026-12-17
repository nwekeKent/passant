import { fromFen, plyOf } from '@/lib/chess/position';
import { endOfDay, startOfDay } from '@/lib/study/day';

import { db as defaultDb, type PassantDB } from './schema';
import type { Card } from './types';

const depth = ({ fen }: Card) => plyOf(fromFen(fen));

/**
 * Opening cards swap places so that earlier moves come first: a card shows
 * the moves so far, which would answer the ones before it.
 */
function openingsInOrder(cards: Card[]): Card[] {
  const openings = cards
    .filter((card) => card.kind === 'opening')
    .sort((a, b) => depth(a) - depth(b));
  return cards.map((card) =>
    card.kind === 'opening' ? openings.shift()! : card,
  );
}

/**
 * Cards due by the end of today, most overdue first. With a daily limit, only
 * as many as are left of it: what's been reviewed today counts. Openings are
 * asked in the order of their moves.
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
  if (!limit) return openingsInOrder(due);
  const done = await db.reviews
    .where('reviewedAt')
    .between(startOfDay(now), endOfDay(now), true, true)
    .count();
  return openingsInOrder(due.slice(0, Math.max(0, limit - done)));
}
