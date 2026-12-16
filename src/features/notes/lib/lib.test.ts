import type { NoteWithSource } from '@/lib/db';

import { countSources, countTags, filterNotes } from './filter-notes';
import { describeShapes, mergeShapes } from './shapes';

const note = (
  id: number,
  tags: string[],
  source?: Partial<NoteWithSource['source']>,
) => ({ id, tags, source }) as NoteWithSource;
const book = (bookId: number, title: string) =>
  ({ kind: 'book', bookId, title }) as const;

const notes = [
  note(1, ['pins', 'endings'], book(1, 'My System')),
  note(2, ['pins'], book(2, 'Endings')),
  note(3, ['pins'], { kind: 'game', gameId: 1 }),
  note(4, ['endings']),
];
const ids = (search: Parameters<typeof filterNotes>[1]) =>
  filterNotes(notes, search).map((n) => n.id);

describe('filtering notes', () => {
  it('combines tag and source', () => {
    expect(ids({})).toEqual([1, 2, 3, 4]);
    expect(ids({ tag: 'pins' })).toEqual([1, 2, 3]);
    expect(ids({ tag: 'pins', book: 1 })).toEqual([1]);
    expect(ids({ tag: 'endings', from: 'games' })).toEqual([]);
  });

  it('counts what each choice would show', () => {
    expect(countTags(notes, { book: 1 })).toEqual([
      { tag: 'endings', count: 1 },
      { tag: 'pins', count: 1 },
    ]);
    expect(countTags(notes, { book: 2, tag: 'endings' })).toEqual([
      { tag: 'endings', count: 0 },
      { tag: 'pins', count: 1 },
    ]);
    expect(countSources(notes, { tag: 'endings' })).toEqual({
      books: [
        { id: 2, title: 'Endings', count: 0 },
        { id: 1, title: 'My System', count: 1 },
      ],
      games: 0,
    });
    expect(countSources([], {})).toEqual({ books: [], games: undefined });
  });
});

describe('shapes', () => {
  it('lets a new arrow replace the same one', () => {
    const old = { orig: 'e2', dest: 'e4', brush: 'green' };
    const red = { ...old, brush: 'red' };
    const circle = { orig: 'e2', brush: 'blue' };
    expect(mergeShapes([old, circle], [red])).toEqual([circle, red]);
    expect(describeShapes([old, circle])).toBe('e2 to e4, e2');
  });
});
