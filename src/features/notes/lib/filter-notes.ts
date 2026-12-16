import type { NoteWithSource } from '@/lib/db';

/** What the Notes screen shows, as kept in the URL. */
export type NotesSearch = {
  tag?: string;
  book?: number;
  /** Notes taken in Analysis. */
  from?: 'games';
};

export type Counted<T> = T & { count: number };

const inSource = (note: NoteWithSource, { book, from }: NotesSearch) =>
  (!book || (note.source?.kind === 'book' && note.source.bookId === book)) &&
  (from !== 'games' || note.source?.kind === 'game');

const hasTag = (note: NoteWithSource, { tag }: NotesSearch) =>
  !tag || note.tags.includes(tag);

export function filterNotes(notes: NoteWithSource[], search: NotesSearch) {
  return notes.filter((n) => inSource(n, search) && hasTag(n, search));
}

/** Tags with how many notes each would show, given the chosen source. */
export function countTags(
  notes: NoteWithSource[],
  search: NotesSearch,
): Counted<{ tag: string }>[] {
  const counts = new Map<string, number>();
  for (const note of notes) {
    const counted = inSource(note, search) ? 1 : 0;
    for (const tag of note.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + counted);
    }
  }
  return [...counts]
    .filter(([tag, count]) => count > 0 || tag === search.tag)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}

/** Books and games with notes, counted given the chosen tag. */
export function countSources(notes: NoteWithSource[], search: NotesSearch) {
  const books = new Map<number, Counted<{ id: number; title: string }>>();
  let games = 0;
  let anyGames = false;
  for (const note of notes) {
    const { source } = note;
    const counted = hasTag(note, search) ? 1 : 0;
    if (source?.kind === 'game') {
      anyGames = true;
      games += counted;
    } else if (source) {
      const { bookId: id, title } = source;
      const count = (books.get(id)?.count ?? 0) + counted;
      books.set(id, { id, title, count });
    }
  }
  return {
    books: [...books.values()].sort((a, b) => a.title.localeCompare(b.title)),
    games: anyGames ? games : undefined,
  };
}
