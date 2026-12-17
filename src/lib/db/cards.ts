import { fromFen, play } from '@/lib/chess/position';
import { positionKey } from '@/lib/chess/position-key';
import type { Puzzle } from '@/lib/puzzles';
import { startOfTomorrow } from '@/lib/study/day';
import { newCardState, review, type Grade } from '@/lib/study/scheduler';

import { openingCard, refreshOpeningCard } from './lines';
import { db as defaultDb, type PassantDB } from './schema';
import type { Card, New, Note, Review } from './types';

const isFromNote = (card: Card) =>
  card.kind === 'find-move' || card.kind === 'recall-note';

/** The practice card made from a note, if there is one. */
export function noteCard(
  noteId: number,
  db: PassantDB = defaultDb,
): Promise<Card | undefined> {
  return db.cards.where({ refId: noteId }).filter(isFromNote).first();
}

/**
 * Practise a note: find `answer` (SAN) from its position, or recall the note
 * when there's no answer. A note has one card; changing the answer starts it
 * afresh. A position with the same answer isn't added twice (S2).
 */
export async function addNoteCard(
  note: Pick<Note, 'id' | 'fen'>,
  answer: string | undefined,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<void> {
  let san: string | undefined;
  if (answer) {
    const played = play(fromFen(note.fen), answer);
    if ('error' in played) throw new Error(played.error);
    san = played.san;
  }
  await db.transaction('rw', [db.cards, db.reviews], async () => {
    const existing = await noteCard(note.id, db);
    if (existing && existing.answer === san) return;
    if (existing) await deleteCard(existing.id, db);
    const key = positionKey(note.fen);
    const twin = await db.cards
      .where({ positionKey: key })
      .filter((c) => c.kind === 'find-move' && c.answer === san)
      .first();
    if (san && twin) return;
    const fsrs = newCardState(now);
    const card: New<Card> = {
      kind: san ? 'find-move' : 'recall-note',
      refId: note.id,
      positionKey: key,
      fen: note.fen,
      ...(san && { answer: san }),
      fsrs,
      due: fsrs.due,
    };
    await db.cards.add(card as Card);
  });
}

async function deleteCard(id: number, db: PassantDB) {
  await db.reviews.where({ cardId: id }).delete();
  await db.cards.delete(id);
}

export async function deleteNoteCard(
  noteId: number,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.transaction('rw', [db.cards, db.reviews], async () => {
    const card = await noteCard(noteId, db);
    if (card) await deleteCard(card.id, db);
  });
}

export type RemovedCard = { card: Card; reviews: Review[] };

/**
 * Stop practising a card, whatever it came from. Gives back what
 * `restoreCard` needs to undo it, or undefined if it was gone already.
 */
export async function removeCard(
  id: number,
  db: PassantDB = defaultDb,
): Promise<RemovedCard | undefined> {
  return db.transaction('rw', [db.cards, db.reviews], async () => {
    const card = await db.cards.get(id);
    if (!card) return undefined;
    const reviews = await db.reviews.where({ cardId: id }).toArray();
    await deleteCard(id, db);
    return { card, reviews };
  });
}

/**
 * Put a card back as it was, history and due date included. An opening card
 * follows its lines, which may have changed since.
 */
export async function restoreCard(
  { card, reviews }: RemovedCard,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.transaction('rw', [db.lines, db.cards, db.reviews], async () => {
    const opening = card.kind === 'opening';
    const twin = opening && (await openingCard(card.positionKey, db));
    if (twin) await deleteCard(twin.id, db);
    await db.cards.put(card);
    await db.reviews.bulkPut(reviews);
    if (opening) await refreshOpeningCard(card.positionKey, db);
  });
}

export type Mistake = {
  fen: string;
  /** SAN, as are `alsoGood`. */
  answer: string;
  alsoGood: string[];
};

/**
 * Practise positions from a game where you went wrong (S4). One that's already
 * practised with the same answer isn't added twice. Returns how many were new.
 */
export async function addMistakeCards(
  gameId: number,
  mistakes: Mistake[],
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<number> {
  const cards = mistakes.map(({ fen, answer, alsoGood }): New<Card> => {
    const pos = fromFen(fen);
    for (const san of [answer, ...alsoGood]) {
      const played = play(pos, san);
      if ('error' in played) throw new Error(played.error);
    }
    const fsrs = newCardState(now);
    return {
      kind: 'blunder',
      refId: gameId,
      positionKey: positionKey(pos),
      fen,
      answer,
      ...(alsoGood.length > 0 && { alsoGood }),
      fsrs,
      due: fsrs.due,
    };
  });
  return db.transaction('rw', db.cards, async () => {
    let added = 0;
    for (const card of cards) {
      const twin = await db.cards
        .where({ positionKey: card.positionKey })
        .filter((c) => c.answer === card.answer)
        .first();
      if (twin) continue;
      await db.cards.add(card as Card);
      added++;
    }
    return added;
  });
}

/** Record a review and say when the card is due next. */
export async function gradeCard(
  cardId: number,
  grade: Grade,
  db: PassantDB = defaultDb,
  now = Date.now(),
  retention?: number,
): Promise<void> {
  await db.transaction('rw', [db.cards, db.reviews], async () => {
    const card = await db.cards.get(cardId);
    if (!card) throw new Error('That card is gone');
    const fsrs = review(card.fsrs, grade, now, retention);
    await db.cards.update(cardId, { fsrs, due: fsrs.due });
    await db.reviews.add({ cardId, grade, reviewedAt: now });
  });
}

/** Record a go at a puzzle. A missed one is due again tomorrow (P3). */
export async function savePuzzleAttempt(
  puzzle: Puzzle,
  solved: boolean,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', [db.cards, db.puzzleAttempts], async () => {
    const { id: puzzleId, rating, topics } = puzzle;
    await db.puzzleAttempts.add({ puzzleId, rating, topics, solved, at: now });
    if (solved) return;
    const key = positionKey(puzzle.fen);
    const card = await db.cards
      .where({ positionKey: key })
      .filter((c) => c.puzzle?.id === puzzleId)
      .first();
    if (card) {
      // Already practised: only bring it forward.
      const due = Math.min(card.due, startOfTomorrow(now));
      await db.cards.update(card.id, { due });
      return;
    }
    const fsrs = newCardState(now);
    const added: New<Card> = {
      kind: 'puzzle',
      refId: 0,
      puzzle,
      positionKey: key,
      fen: puzzle.fen,
      fsrs,
      due: fsrs.due,
    };
    await db.cards.add(added as Card);
  });
}
