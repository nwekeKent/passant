import type Dexie from 'dexie';

/**
 * Every schema version, oldest first. Never edit or remove a version that has
 * shipped: users' books live only here. Add a new `db.version(n)` with an
 * `.upgrade()` instead.
 */
export const SCHEMA_VERSION = 1;

export function applyMigrations(db: Dexie) {
  db.version(1).stores({
    books: '++id, title, updatedAt',
    chapters: '++id, bookId, order',
    examples: '++id, chapterId, bookId, order, page',
    games: '++id, &[source+sourceId], source, playedAt, *positionKeys',
    notes: '++id, positionKey, bookId, exampleId, gameId, *tags, updatedAt',
    cards: '++id, kind, refId, due, positionKey',
    reviews: '++id, cardId, reviewedAt',
    cache: 'key, expiresAt',
    settings: 'key',
  });
}
