import Dexie, { type EntityTable } from 'dexie';

import { applyMigrations } from './migrations';
import type {
  Book,
  CacheEntry,
  Card,
  Chapter,
  Example,
  Game,
  Line,
  Note,
  PuzzleAttempt,
  Review,
  SettingEntry,
} from './types';

export const DB_NAME = 'passant';

export class PassantDB extends Dexie {
  books!: EntityTable<Book, 'id'>;
  chapters!: EntityTable<Chapter, 'id'>;
  examples!: EntityTable<Example, 'id'>;
  games!: EntityTable<Game, 'id'>;
  notes!: EntityTable<Note, 'id'>;
  cards!: EntityTable<Card, 'id'>;
  reviews!: EntityTable<Review, 'id'>;
  puzzleAttempts!: EntityTable<PuzzleAttempt, 'id'>;
  lines!: EntityTable<Line, 'id'>;
  cache!: EntityTable<CacheEntry, 'key'>;
  settings!: EntityTable<SettingEntry, 'key'>;

  constructor(name = DB_NAME) {
    super(name);
    applyMigrations(this);
  }
}

/** The app's database. Only `api/` hooks and `lib/` code touch it. */
export const db = new PassantDB();
