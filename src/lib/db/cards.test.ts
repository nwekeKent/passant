import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { START_FEN } from '@/lib/chess/position';
import type { Puzzle } from '@/lib/puzzles';
import { startOfTomorrow } from '@/lib/study/day';

import {
  addMistakeCards,
  addNoteCard,
  deleteNoteCard,
  gradeCard,
  noteCard,
  removeCard,
  restoreCard,
  savePuzzleAttempt,
} from './cards';
import { dueCards } from './due';
import { PassantDB } from './schema';

let n = 0;
const freshDb = () => new PassantDB(`cards-test-${n++}`);
const now = new Date(2026, 11, 16, 15).getTime();
const tomorrow = startOfTomorrow(now);
const puzzle: Puzzle = {
  id: '00sHx',
  fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'],
  rating: 1760,
  topics: ['mateIn2'],
};

describe('removing a card', () => {
  it('takes its reviews too, and can be undone', async () => {
    const db = freshDb();
    await savePuzzleAttempt(puzzle, false, db, now);
    await addNoteCard({ id: 1, fen: START_FEN }, 'e4', db, now);
    const [card, other] = await db.cards.toArray();
    await gradeCard(card.id, 3, db, tomorrow);
    await gradeCard(other.id, 3, db, tomorrow);
    const before = await db.cards.get(card.id);

    const removed = (await removeCard(card.id, db))!;
    expect(await db.cards.toArray()).toHaveLength(1);
    expect((await db.reviews.toArray()).map((r) => r.cardId)).toEqual([
      other.id,
    ]);
    // What was solved and missed isn't forgotten.
    expect(await db.puzzleAttempts.count()).toBe(1);
    expect(await removeCard(card.id, db)).toBeUndefined();

    await restoreCard(removed, db);
    expect(await db.cards.get(card.id)).toEqual(before);
    expect(await db.reviews.count()).toBe(2);
  });

  it('lets a puzzle come back if it is missed again', async () => {
    const db = freshDb();
    await savePuzzleAttempt(puzzle, false, db, now);
    const [card] = await db.cards.toArray();
    await removeCard(card.id, db);
    await savePuzzleAttempt(puzzle, false, db, tomorrow);
    expect(await db.cards.count()).toBe(1);
  });
});

describe('cards from notes', () => {
  const note = { id: 1, fen: START_FEN };

  it('ask for the move, or to recall the note, from tomorrow', async () => {
    const db = freshDb();
    await addNoteCard(note, 'e4', db, now);
    await addNoteCard({ ...note, id: 2 }, undefined, db, now);
    expect(await noteCard(1, db)).toMatchObject({
      kind: 'find-move',
      answer: 'e4',
      due: tomorrow,
    });
    expect((await noteCard(2, db))!.kind).toBe('recall-note');
    await expect(addNoteCard(note, 'e5', db)).rejects.toThrow('legal');
  });

  it('are not added twice for the same position and answer', async () => {
    const db = freshDb();
    await addNoteCard(note, 'e4', db, now);
    await addNoteCard(note, 'e4', db, now + 1);
    await addNoteCard({ ...note, id: 2 }, 'e4', db, now);
    expect(await db.cards.count()).toBe(1);
    await addNoteCard({ ...note, id: 2 }, 'd4', db, now);
    expect(await db.cards.count()).toBe(2);
  });

  it('start afresh with a new answer, and can be removed', async () => {
    const db = freshDb();
    await addNoteCard(note, 'e4', db, now);
    await gradeCard((await noteCard(1, db))!.id, 3, db, tomorrow);
    await addNoteCard(note, 'd4', db, now);
    expect(await noteCard(1, db)).toMatchObject({
      answer: 'd4',
      due: tomorrow,
    });
    expect(await db.reviews.count()).toBe(0);
    await deleteNoteCard(1, db);
    expect(await db.cards.count()).toBe(0);
  });

  it('move on when graded', async () => {
    const db = freshDb();
    await addNoteCard(note, 'e4', db, now);
    const { id } = (await noteCard(1, db))!;
    await gradeCard(id, 4, db, tomorrow);
    const card = (await db.cards.get(id))!;
    expect(card.due).toBeGreaterThan(tomorrow);
    expect(card.due).toBe(card.fsrs.due);
    expect(await db.reviews.toArray()).toMatchObject([
      { cardId: id, grade: 4, reviewedAt: tomorrow },
    ]);
  });
});

describe('puzzles', () => {
  it('come back tomorrow when missed, once', async () => {
    const db = freshDb();
    await savePuzzleAttempt(puzzle, true, db, now);
    expect(await db.cards.count()).toBe(0);
    await savePuzzleAttempt(puzzle, false, db, now);
    await savePuzzleAttempt(puzzle, false, db, now);
    expect(await db.cards.toArray()).toMatchObject([
      { kind: 'puzzle', puzzle, due: tomorrow },
    ]);
    expect(await db.puzzleAttempts.count()).toBe(3);
  });

  it('are brought forward when missed again later', async () => {
    const db = freshDb();
    await savePuzzleAttempt(puzzle, false, db, now);
    const [{ id }] = await db.cards.toArray();
    await gradeCard(id, 4, db, tomorrow);
    await savePuzzleAttempt(puzzle, false, db, tomorrow);
    expect((await db.cards.get(id))!.due).toBe(startOfTomorrow(tomorrow));
  });
});

it('opens a database from before puzzles with its data', async () => {
  const name = `cards-test-${n++}`;
  const old = new Dexie(name);
  old.version(1).stores({
    notes: '++id, positionKey, bookId, exampleId, gameId, *tags, updatedAt',
  });
  await old.table('notes').add({ body: 'Keep me' });
  old.close();
  const db = new PassantDB(name);
  expect(await db.notes.toArray()).toMatchObject([{ body: 'Keep me' }]);
  expect(await db.puzzleAttempts.count()).toBe(0);
});

describe('daily limit', () => {
  it('counts what was reviewed today', async () => {
    const db = freshDb();
    for (const id of [1, 2, 3, 4]) {
      await addNoteCard({ id, fen: START_FEN }, undefined, db, now);
    }
    const due = (limit?: number) => dueCards(limit, db, tomorrow);
    expect(await due()).toHaveLength(4);
    const [first, second] = await due(2);
    await gradeCard(first.id, 3, db, tomorrow);
    expect((await due(2)).map((c) => c.id)).toEqual([second.id]);
    await gradeCard(second.id, 3, db, tomorrow);
    expect(await due(2)).toEqual([]);
    expect(await due()).toHaveLength(2);
  });
});

describe('cards from mistakes', () => {
  const mistake = { fen: START_FEN, answer: 'e4', alsoGood: ['d4'] };

  it('ask for a better move from tomorrow, once for each position', async () => {
    const db = freshDb();
    expect(await addMistakeCards(7, [mistake], db, now)).toBe(1);
    expect((await db.cards.toArray())[0]).toMatchObject({
      kind: 'blunder',
      refId: 7,
      answer: 'e4',
      alsoGood: ['d4'],
      due: tomorrow,
    });
    expect(await addMistakeCards(8, [mistake], db, now)).toBe(0);
    expect(await db.cards.count()).toBe(1);
  });

  it('are refused, all of them, if a move is not legal', async () => {
    const db = freshDb();
    await expect(
      addMistakeCards(7, [mistake, { ...mistake, alsoGood: ['e5'] }], db),
    ).rejects.toThrow('legal');
    expect(await db.cards.count()).toBe(0);
  });
});
