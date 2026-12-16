import { exampleTitle, pageLabel } from '@/lib/books/labels';
import { gameTitle } from '@/lib/chess/game-info';
import {
  findPosition,
  getNode,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { positionKey } from '@/lib/chess/position-key';

import { treeOf } from './games';
import { db as defaultDb, type PassantDB } from './schema';
import type { BookFormat, New, Note } from './types';

/** What the reader writes. */
export type NoteContent = Pick<Note, 'title' | 'body' | 'tags' | 'shapes'>;

/** Where a note was taken. */
export type SourceRef = Pick<
  Note,
  'bookId' | 'exampleId' | 'nodeId' | 'page' | 'gameId' | 'ply'
>;

/** A note's source as it is now: titles change, and moves can be deleted. */
export type NoteSource = {
  title: string;
  /** "Example 3, page 87" */
  detail?: string;
} & (
  | {
      kind: 'book';
      bookId: number;
      format: BookFormat;
      page?: number;
      exampleId?: number;
      nodeId?: string;
    }
  | { kind: 'game'; gameId: number; nodeId?: string }
);

export type NoteWithSource = Note & { source?: NoteSource };

const same = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

/**
 * Trim tags and drop repeats. "PINS" becomes "pins" if that's how it's already
 * spelled in `existing`, so one tag doesn't turn into two.
 */
export function cleanTags(tags: string[], existing: string[] = []): string[] {
  const cleaned: string[] = [];
  for (const tag of tags) {
    const name = tag.trim().replace(/\s+/g, ' ');
    if (!name || cleaned.some((t) => same(t, name))) continue;
    cleaned.push(existing.find((t) => same(t, name)) ?? name);
  }
  return cleaned;
}

async function allTags(db: PassantDB): Promise<string[]> {
  return (await db.notes.orderBy('tags').uniqueKeys()) as string[];
}

async function clean(content: NoteContent, db: PassantDB) {
  return {
    title: content.title?.trim() || undefined,
    body: content.body.trim(),
    tags: cleanTags(content.tags, await allTags(db)),
    shapes: content.shapes.map(({ orig, dest, brush }) => ({
      orig,
      ...(dest && { dest }),
      brush,
    })),
  } satisfies NoteContent;
}

/** Attach a note to a position. */
export async function saveNote(
  fen: string,
  content: NoteContent,
  source: SourceRef = {},
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<number> {
  return db.transaction('rw', db.notes, async () => {
    const note: New<Note> = {
      positionKey: positionKey(fen),
      fen,
      ...(await clean(content, db)),
      ...source,
      createdAt: now,
      updatedAt: now,
    };
    return db.notes.add(note as Note);
  });
}

export async function updateNote(
  id: number,
  content: NoteContent,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.notes, async () => {
    const changes = { ...(await clean(content, db)), updatedAt: now };
    if (!(await db.notes.update(id, changes))) {
      throw new Error('That note is gone');
    }
  });
}

/** Delete a note with its practice cards and their reviews. */
export async function deleteNote(
  id: number,
  db: PassantDB = defaultDb,
): Promise<void> {
  await db.transaction('rw', [db.notes, db.cards, db.reviews], async () => {
    const cardIds = await db.cards
      .where({ refId: id })
      // A blunder card's refId is a game.
      .filter((card) => card.kind !== 'blunder')
      .primaryKeys();
    await db.reviews.where('cardId').anyOf(cardIds).delete();
    await db.cards.bulkDelete(cardIds);
    await db.notes.delete(id);
  });
}

/**
 * Rename a tag in every note. Naming it after another tag merges the two.
 * Returns the name it ended up with.
 */
export async function renameTag(
  from: string,
  to: string,
  db: PassantDB = defaultDb,
): Promise<string> {
  return db.transaction('rw', db.notes, async () => {
    const others = (await allTags(db)).filter((t) => t !== from);
    const [name] = cleanTags([to], others);
    if (!name) throw new Error('A tag needs a name');
    await db.notes
      .where('tags')
      .equals(from)
      .modify((note) => {
        note.tags = cleanTags(note.tags.map((t) => (t === from ? name : t)));
      });
    return name;
  });
}

/** Where a position is now: at its move, or wherever else it comes up. */
function locate(tree: MoveTree, note: Note): NodeId | undefined {
  if (note.nodeId) {
    const node = getNode(tree, note.nodeId);
    if (node) return node.id;
  }
  return findPosition(tree, note.positionKey);
}

/** Look up where each note came from. Gone books and games leave none. */
export async function findSources(
  notes: Note[],
  db: PassantDB = defaultDb,
): Promise<NoteWithSource[]> {
  const load = async <T>(
    ids: (number | undefined)[],
    get: (ids: number[]) => Promise<(T | undefined)[]>,
  ) => {
    const unique = [...new Set(ids.filter((id) => id !== undefined))];
    const found = await get(unique);
    return new Map(unique.map((id, i) => [id, found[i]]));
  };
  const books = await load(
    notes.map((n) => n.bookId),
    (ids) => db.books.bulkGet(ids),
  );
  const examples = await load(
    notes.map((n) => n.exampleId),
    (ids) => db.examples.bulkGet(ids),
  );
  const games = await load(
    notes.map((n) => n.gameId),
    (ids) => db.games.bulkGet(ids),
  );

  return notes.map((note) => {
    const game = games.get(note.gameId!);
    if (game) {
      return {
        ...note,
        source: {
          kind: 'game',
          gameId: game.id,
          title: gameTitle(game.headers),
          nodeId: locate(treeOf(game), note) ?? undefined,
        },
      };
    }
    const book = books.get(note.bookId!);
    if (!book) return note;
    const example = examples.get(note.exampleId!);
    const at = example && locate(example.tree, note);
    // An example the position is no longer in wouldn't show it.
    const shown = at === undefined ? undefined : example;
    const page = note.page ?? example?.page;
    return {
      ...note,
      source: {
        kind: 'book',
        bookId: book.id,
        format: book.format,
        title: book.title,
        detail:
          [
            shown && exampleTitle(shown),
            page && pageLabel(book, page).toLowerCase(),
          ]
            .filter(Boolean)
            .join(', ') || undefined,
        page,
        exampleId: shown?.id,
        nodeId: at ?? undefined,
      },
    };
  });
}
