/**
 * Stored records (ARCHITECTURE.md §5.2). Every position reference uses the
 * position key (FEN without move counters), never a move sequence.
 */

// Placeholders until Phase 1 (move tree) and Phase 5 (ts-fsrs) fill them in.
export type MoveNode = {
  id: string;
  san: string;
  uci: string;
  fenAfter: string;
  ply: number;
  nags?: number[];
  comment?: string;
  children: MoveNode[];
  source?: 'book' | 'user' | 'ai';
};
export type MoveTree = { startFen: string; root: MoveNode[] };

export type TextAnchor = {
  kind: 'move' | 'diagram';
  /** Character offsets in the chapter text. */
  start: number;
  end: number;
  nodeId?: string;
};

export type FsrsState = {
  due: number;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview?: number;
};

export type Book = {
  id: number;
  title: string;
  author?: string;
  isbn?: string;
  format: 'epub' | 'paste';
  coverBlobId?: number;
  coverColor: number;
  epubBlob?: Blob;
  progress: { exampleId?: number; nodeId?: string; page?: number; pct: number };
  createdAt: number;
  updatedAt: number;
};

export type Chapter = {
  id: number;
  bookId: number;
  order: number;
  title: string;
  epubHref?: string;
  parseState: 'pending' | 'ready' | 'needs-review';
  issues: number;
};

export type Example = {
  id: number;
  chapterId: number;
  bookId: number;
  order: number;
  label?: string;
  page?: number;
  start: {
    fen: string;
    source: 'initial' | 'fen' | 'setup' | 'continued' | 'masters';
  };
  tree: MoveTree;
  anchors?: TextAnchor[];
  mastersGameId?: string;
};

export type GameAnalysis = {
  ply: number;
  before: number;
  after: number;
  judgment: 'inaccuracy' | 'mistake' | 'blunder';
  best: string;
};

export type Game = {
  id: number;
  source: 'lichess' | 'chesscom' | 'pgn';
  sourceId: string;
  pgn: string;
  headers: Record<string, string>;
  playedAt?: number;
  positionKeys: string[];
  analysis?: GameAnalysis[];
};

export type Note = {
  id: number;
  positionKey: string;
  fen: string;
  title?: string;
  body: string;
  tags: string[];
  shapes: { orig: string; dest?: string; brush: string }[];
  bookId?: number;
  exampleId?: number;
  nodeId?: string;
  page?: number;
  gameId?: number;
  ply?: number;
  createdAt: number;
  updatedAt: number;
};

export type CardKind = 'find-move' | 'recall-note' | 'blunder';

export type Card = {
  id: number;
  kind: CardKind;
  /** Note id for find-move and recall-note; game id for blunder. */
  refId: number;
  positionKey: string;
  fen: string;
  answer?: string;
  fsrs: FsrsState;
  due: number;
};

export type Review = {
  id: number;
  cardId: number;
  grade: 1 | 2 | 3 | 4;
  reviewedAt: number;
};

export type CacheEntry = { key: string; value: unknown; expiresAt: number };

export type SettingEntry = { key: string; value: unknown };

/** A record before Dexie assigns its id. */
export type New<T extends { id: number }> = Omit<T, 'id'> & { id?: number };
