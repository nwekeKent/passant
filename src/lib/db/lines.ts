import { fromFen, play, START_FEN, toFen } from '@/lib/chess/position';
import { positionKey } from '@/lib/chess/position-key';
import { newCardState } from '@/lib/study/scheduler';

import { db as defaultDb, type PassantDB } from './schema';
import type { Card, Line, New } from './types';

export type NewLine = Pick<Line, 'name' | 'side' | 'moves' | 'guide'>;

type Step = { key: string; fen: string; san: string; mine: boolean };

/** Each position of a line before its move. Throws on an illegal move. */
export function lineSteps({ side, moves }: Pick<Line, 'side' | 'moves'>) {
  let pos = fromFen(START_FEN);
  return moves.map((move): Step => {
    const played = play(pos, move);
    if ('error' in played) throw new Error(played.error);
    const step = {
      key: positionKey(pos),
      fen: toFen(pos),
      san: played.san,
      mine: pos.turn === side,
    };
    pos = played.pos;
    return step;
  });
}

/** The line as it's compared: same side, same moves. */
export const lineIdentity = ({ side, moves }: Pick<Line, 'side' | 'moves'>) =>
  `${side} ${moves.join(' ')}`;

/** The lines that go through a position on one side, oldest first. */
const linesThrough = (key: string, side: Line['side'], db: PassantDB) =>
  db.lines
    .where('positionKeys')
    .equals(key)
    .filter((line) => line.side === side)
    .sortBy('id');

/** Every place a line reaches a position with a move to follow. */
const placesInLine = (
  { positionKeys }: Pick<Line, 'positionKeys'>,
  key: string,
) => positionKeys.flatMap((found, i) => (found === key ? [i] : []));

/**
 * Where a line reaches a position, as a place in its moves: the one where it
 * plays `san`, or else the first. Lines get to one by different moves, and
 * may come back to it. -1 if it never does.
 */
export function placeInLine(
  line: Pick<Line, 'positionKeys' | 'moves'>,
  key: string,
  san?: string,
): number {
  const places = placesInLine(line, key);
  return places.find((i) => line.moves[i] === san) ?? places[0] ?? -1;
}

/** Every move your lines play from a position, oldest line first. */
async function answersAt(key: string, db: PassantDB): Promise<string[]> {
  const lines = await linesThrough(key, fromFen(`${key} 0 1`).turn, db);
  const answers = lines.flatMap((line) =>
    placesInLine(line, key).map((i) => line.moves[i]),
  );
  return [...new Set(answers)];
}

export const openingCard = (key: string, db: PassantDB) =>
  db.cards
    .where({ positionKey: key })
    .filter((card) => card.kind === 'opening')
    .first();

/**
 * Whether a position's card was stopped for good: lines go through it, not
 * counting `added`, but it has none.
 */
export async function isStopped(
  key: string,
  db: PassantDB,
  added?: number,
): Promise<boolean> {
  if (await openingCard(key, db)) return false;
  const lines = await linesThrough(key, fromFen(`${key} 0 1`).turn, db);
  return lines.some(({ id }) => id !== added);
}

/** Bring a card's answers into step with the lines. None left: it goes. */
export async function refreshOpeningCard(
  key: string,
  db: PassantDB = defaultDb,
): Promise<void> {
  const card = await openingCard(key, db);
  if (!card) return;
  const [answer, ...alsoGood] = await answersAt(key, db);
  if (!answer) {
    await db.reviews.where({ cardId: card.id }).delete();
    await db.cards.delete(card.id);
    return;
  }
  await db.cards.update(card.id, {
    answer,
    alsoGood: alsoGood.length > 0 ? alsoGood : undefined,
  });
}

/**
 * Learn lines from the starting position (S5). Each position where it's your
 * move becomes one card, shared by every line that goes through it, and due
 * from tomorrow. One that was stopped stays away. A line that's here already
 * isn't added twice. Returns the ids, in order.
 */
export async function addLines(
  lines: NewLine[],
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<number[]> {
  const ready = lines.map((line) => {
    const steps = lineSteps(line);
    if (!steps.some((step) => step.mine)) {
      throw new Error('That line has no move of yours in it');
    }
    return { line: { ...line, moves: steps.map((s) => s.san) }, steps };
  });
  return db.transaction('rw', [db.lines, db.cards, db.reviews], async () => {
    const known = new Map(
      (await db.lines.toArray()).map((line) => [lineIdentity(line), line.id]),
    );
    const ids: number[] = [];
    for (const { line, steps } of ready) {
      const existing = known.get(lineIdentity(line));
      if (existing !== undefined) {
        ids.push(existing);
        continue;
      }
      const added: New<Line> = {
        ...line,
        positionKeys: steps.map((step) => step.key),
        createdAt: now,
      };
      const id = await db.lines.add(added as Line);
      known.set(lineIdentity(line), id);
      ids.push(id);
      for (const { key, fen, san, mine } of steps) {
        if (!mine) continue;
        if (await openingCard(key, db)) {
          await refreshOpeningCard(key, db);
          continue;
        }
        if (await isStopped(key, db, id)) continue;
        const fsrs = newCardState(now);
        const card: New<Card> = {
          kind: 'opening',
          refId: 0,
          positionKey: key,
          fen,
          answer: san,
          fsrs,
          due: fsrs.due,
        };
        await db.cards.add(card as Card);
      }
    }
    return ids;
  });
}

/**
 * Stop learning a line. Cards no other line needs go with it; the rest keep
 * their history.
 */
export async function removeLine(
  id: number,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.transaction('rw', [db.lines, db.cards, db.reviews], async () => {
    const line = await db.lines.get(id);
    if (!line) return;
    await db.lines.delete(id);
    for (const key of new Set(line.positionKeys)) {
      await refreshOpeningCard(key, db);
    }
  });
}

/** The lines that go through a card's position on your side. */
export async function linesOfCard(
  card: Pick<Card, 'positionKey' | 'fen'>,
  db: PassantDB = defaultDb,
): Promise<Line[]> {
  return linesThrough(card.positionKey, fromFen(card.fen).turn, db);
}
