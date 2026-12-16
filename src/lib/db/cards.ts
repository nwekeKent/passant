import { fromFen, play } from '@/lib/chess/position';
import { positionKey } from '@/lib/chess/position-key';
import type { Puzzle } from '@/lib/puzzles';
import { startOfTomorrow } from '@/lib/study/day';
import { newCardState, review, type Grade } from '@/lib/study/scheduler';

import { db as defaultDb, type PassantDB } from './schema';
import type { Card, New, Note } from './types';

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
