import 'fake-indexeddb/auto';

import Dexie from 'dexie';

import { startOfTomorrow } from '@/lib/study/day';

import { gradeCard, removeCard } from './cards';
import { addLines, linesOfCard, removeLine, type NewLine } from './lines';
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
