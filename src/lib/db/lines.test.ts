import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { startOfTomorrow } from '@/lib/study/day';

import { gradeCard, removeCard, restoreCard } from './cards';
import { dueCards } from './due';
import {
  addLines,
  linesOfCard,
  placeInLine,
  removeLine,
  type NewLine,
} from './lines';
import { PassantDB } from './schema';

let n = 0;
const freshDb = () => new PassantDB(`lines-test-${n++}`);
const now = new Date(2026, 11, 17, 15).getTime();
const line = (moves: string, side: NewLine['side'] = 'white'): NewLine => ({
  name: moves,
  side,
  moves: moves.split(' '),
});
const ITALIAN = line('e4 e5 Nf3 Nc6 Bc4');
const SPANISH = line('e4 e5 Nf3 Nc6 Bb5');
const answers = async (db: PassantDB) =>
  (await db.cards.toArray()).map((c) => [c.answer, ...(c.alsoGood ?? [])]);

describe('learning lines', () => {
  it('makes a card for each of your moves, due tomorrow', async () => {
    const db = freshDb();
    await addLines([ITALIAN, line('d4 d5 c4 e6', 'black')], db, now);
    expect(await answers(db)).toEqual([
      ['e4'],
      ['Nf3'],
      ['Bc4'],
      ['d5'],
      ['e6'],
    ]);
    const cards = await db.cards.toArray();
    expect(cards.every((c) => c.due === startOfTomorrow(now))).toBe(true);
  });

  it('shares cards between lines, and takes either move', async () => {
    const db = freshDb();
    await addLines([ITALIAN, SPANISH], db, now);
    expect(await answers(db)).toEqual([['e4'], ['Nf3'], ['Bc4', 'Bb5']]);
    const last = (await db.cards.toArray()).at(-1)!;
    expect(await linesOfCard(last, db)).toHaveLength(2);
  });

  it('keeps the two sides of one position apart', async () => {
    const db = freshDb();
    await addLines([line('e4 e5 Nf3'), line('e4 c5 Nf3 d6', 'black')], db, now);
    expect(await answers(db)).toEqual([['e4'], ['Nf3'], ['c5'], ['d6']]);
  });

  it("doesn't add a line twice", async () => {
    const db = freshDb();
    const [id] = await addLines([ITALIAN], db, now);
    expect(await addLines([ITALIAN, ITALIAN], db, now)).toEqual([id, id]);
    expect(await db.lines.count()).toBe(1);
    expect(await db.cards.count()).toBe(3);
  });

  it('adds nothing when a move is illegal or none is yours', async () => {
    const db = freshDb();
    await expect(addLines([ITALIAN, line('e4 e4')], db)).rejects.toThrow(
      "isn't legal",
    );
    await expect(addLines([line('e4', 'black')], db)).rejects.toThrow('yours');
    expect(await db.lines.count()).toBe(0);
  });
});

describe('a position that comes up twice in one line', () => {
  const SHUFFLE = line('Nf3 Nf6 Ng1 Ng8 e4');

  it('takes the move played each time', async () => {
    const db = freshDb();
    await addLines([SHUFFLE], db, now);
    expect(await answers(db)).toEqual([['Nf3', 'e4'], ['Ng1']]);
  });

  it('finds the place where a move was played', async () => {
    const db = freshDb();
    await addLines([SHUFFLE], db, now);
    const [saved] = await db.lines.toArray();
    const [start] = saved.positionKeys;
    expect(placeInLine(saved, start, 'e4')).toBe(4);
    expect(placeInLine(saved, start, 'Nf3')).toBe(0);
    expect(placeInLine(saved, start, 'd4')).toBe(0);
  });
});

it('finds a shared position at a different move in each line', async () => {
  const db = freshDb();
  // The second takes two extra moves to get there.
  await addLines([line('e4 e5 Nf3'), line('e3 e6 e4 e5 Nf3')], db, now);
  const card = (await db.cards.toArray()).find((c) => c.answer === 'Nf3')!;
  const lines = await linesOfCard(card, db);
  expect(
    lines.map((found) => placeInLine(found, card.positionKey, 'Nf3')),
  ).toEqual([2, 4]);
});

describe('a card that was stopped', () => {
  it("doesn't come back when another line goes through it", async () => {
    const db = freshDb();
    await addLines([ITALIAN], db, now);
    const [first] = await db.cards.toArray();
    await removeCard(first.id, db);
    await addLines([line('e4 c5 Nf3')], db, now);
    expect(await answers(db)).toEqual([['Nf3'], ['Bc4'], ['Nf3']]);
  });

  it('comes back on undo with the moves its lines have now', async () => {
    const db = freshDb();
    await addLines([ITALIAN], db, now);
    const last = (await db.cards.toArray()).at(-1)!;
    const removed = await removeCard(last.id, db);
    await addLines([SPANISH], db, now);
    await restoreCard(removed!, db);
    expect(await answers(db)).toEqual([['e4'], ['Nf3'], ['Bc4', 'Bb5']]);
  });

  it('stays away on undo if its line is gone', async () => {
    const db = freshDb();
    const [id] = await addLines([ITALIAN], db, now);
    const [first] = await db.cards.toArray();
    await gradeCard(first.id, 3, db, now);
    const removed = await removeCard(first.id, db);
    await removeLine(id, db);
    await restoreCard(removed!, db);
    expect(await db.cards.count()).toBe(0);
    expect(await db.reviews.count()).toBe(0);
  });

  it('takes the place of a card made since, on undo', async () => {
    const db = freshDb();
    const [id] = await addLines([ITALIAN], db, now);
    const [first] = await db.cards.toArray();
    await gradeCard(first.id, 3, db, now);
    const removed = await removeCard(first.id, db);
    await removeLine(id, db);
    await addLines([line('e4')], db, now);
    await restoreCard(removed!, db);
    expect((await db.cards.toArray()).map((c) => c.id)).toEqual([first.id]);
    expect(await db.reviews.count()).toBe(1);
  });
});

it("asks a line's moves in order, so none gives away the next", async () => {
  const db = freshDb();
  await addLines([ITALIAN], db, now);
  const [e4, nf3, bc4] = await db.cards.toArray();
  await db.cards.update(nf3.id, { due: 1 });
  await db.cards.update(bc4.id, { due: 2 });
  await db.cards.update(e4.id, { due: 3 });
  const due = await dueCards(0, db, now);
  expect(due.map((card) => card.answer)).toEqual(['e4', 'Nf3', 'Bc4']);
  // A daily limit leaves out the later moves.
  const some = await dueCards(2, db, now);
  expect(some.map((card) => card.answer)).toEqual(['e4', 'Nf3']);
});

describe('removing a line', () => {
  it('only takes cards no other line uses, and their reviews', async () => {
    const db = freshDb();
    const [italian] = await addLines([ITALIAN, SPANISH], db, now);
    const [first, , last] = await db.cards.toArray();
    await gradeCard(first.id, 3, db, now);
    const graded = await db.cards.get(first.id);
    await removeLine(italian, db);
    expect(await answers(db)).toEqual([['e4'], ['Nf3'], ['Bb5']]);
    expect(await db.cards.get(first.id)).toEqual(graded);
    expect((await db.cards.get(last.id))!.alsoGood).toBeUndefined();

    await removeLine((await db.lines.toArray())[0].id, db);
    expect(await db.cards.count()).toBe(0);
    expect(await db.reviews.count()).toBe(0);
  });

  it("doesn't bring back a card that was stopped", async () => {
    const db = freshDb();
    const [italian] = await addLines([ITALIAN, SPANISH], db, now);
    const [first] = await db.cards.toArray();
    await removeCard(first.id, db);
    await removeLine(italian, db);
    expect(await answers(db)).toEqual([['Nf3'], ['Bb5']]);
  });
});

it('upgrades a database from version 3 without losing anything', async () => {
  const name = `lines-upgrade-${n++}`;
  const old = new Dexie(name);
  old.version(3).stores({
    cards: '++id, kind, refId, due, positionKey',
    notes: '++id, positionKey, bookId, exampleId, gameId, *tags, updatedAt',
  });
  await old.table('cards').add({ kind: 'puzzle', refId: 0, due: 1 });
  await old.table('notes').add({ body: 'kept', tags: [] });
  old.close();
  const db = new PassantDB(name);
  expect(await db.cards.count()).toBe(1);
  expect((await db.notes.toArray())[0].body).toBe('kept');
  expect(await db.lines.count()).toBe(0);
});
