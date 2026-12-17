/**
 * Stored records (ARCHITECTURE.md §5.2). Every position reference uses the
 * position key (FEN without move counters), never a move sequence.
 */

import type { MoveTree } from '@/lib/chess/move-tree';
import type { Side } from '@/lib/chess/position';
import type { Score } from '@/lib/engine/score';
import type { Puzzle } from '@/lib/puzzles';

export type FsrsState = {
  due: number;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview?: number;
};

export type BookFormat = 'epub' | 'pdf' | 'paste';

export type Book = {
  id: number;
  title: string;
  author?: string;
  isbn?: string;
  format: BookFormat;
  coverBlobId?: number;
  coverColor: number;
  /** The EPUB or PDF itself. Never leaves the device, not even in exports. */
  fileBlob?: Blob;
  /** SHA-256 of the file, to notice the same book again. */
  fileHash?: string;
  /** Pages of a PDF, or sections of an EPUB. */
  pageCount?: number;
  progress: { exampleId?: number; nodeId?: string; page?: number; pct: number };
  /** Guess the move is on for this book (B5). */
  guess?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type Chapter = {
  id: number;
  bookId: number;
  order: number;
  title: string;
  /** File inside the EPUB. */
  epubHref?: string;
  /** Where it starts: a PDF page, or the section's number in an EPUB. */
  page?: number;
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
  mastersGameId?: string;
  /**
   * Examples read straight from an EPUB: where their text starts in the
   * section (`page`), and the reader's answers about it, by offset from there.
   */
  textStart?: number;
  fixes?: Record<number, string | null>;
};

/** What the engine thought of one position of a reviewed game (G3). */
export type ReviewedPosition = {
  /** From White's side. */
  score: Score;
  /** The best moves, best first. None if the game is over here. */
  moves: { uci: string; score: Score }[];
  /** What Lichess called the move that led here, if it faulted it. */
  judgment?: 'inaccuracy' | 'mistake' | 'blunder';
  /** A review from Lichess: `moves` has been filled in on this device. */
  checked?: boolean;
};

/**
 * A review of a game's own moves. `positions` starts with the one before the
 * first move and grows as the review goes, so a stopped one can go on.
 */
export type GameReview = {
  /** Made from Lichess's own analysis. Otherwise by the engine here. */
  source?: 'lichess';
  depth: number;
  positions: ReviewedPosition[];
  /** How many moves are known opening theory, and what it's called. */
  book: number;
  opening?: string;
  /** When every position was done. */
  finishedAt?: number;
};

export type Speed =
  | 'bullet'
  | 'blitz'
  | 'rapid'
  | 'classical'
  | 'correspondence';

/** Someone whose games are imported: you, or a person you'll play (G1). */
export type Player = {
  /** "lichess:name", in lower case. What games list in `players`. */
  id: string;
  name: string;
  isMe: boolean;
  speeds: Speed[];
  /**
   * Every game of these speeds between the two is here. Both missing: none
   * have been found yet.
   */
  oldest?: number;
  newest?: number;
  /** There's nothing before `oldest`. */
  complete?: boolean;
};

export type Game = {
  id: number;
  source: 'lichess' | 'chesscom' | 'pgn';
  sourceId: string;
  /** As imported. The player's own variations live in `tree`. */
  pgn: string;
  tree?: MoveTree;
  headers: Record<string, string>;
  playedAt?: number;
  /** Imported games: the accounts that played, as `Player.id`. */
  players?: string[];
  speed?: Speed;
  /** Imported games: the moves in SAN, with spaces between. */
  moves?: string;
  /**
   * The main line's positions from the start, one per move. Pasted games
   * saved before version 3 have repeated positions once.
   */
  positionKeys: string[];
  review?: GameReview;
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

/** A line you're learning, from the starting position (S5). */
export type Line = {
  id: number;
  name: string;
  /** The side you play. */
  side: Side;
  /** SAN, both sides' moves. */
  moves: string[];
  /** The position before each move. */
  positionKeys: string[];
  /** The written guide it came from, if any. */
  guide?: string;
  createdAt: number;
};

export type CardKind =
  | 'find-move'
  | 'recall-note'
  | 'blunder'
  | 'puzzle'
  | 'opening';

export type Card = {
  id: number;
  kind: CardKind;
  /**
   * Note id for find-move and recall-note; game id for blunder. None (0) for
   * a puzzle, which comes with the card, and for an opening, which may belong
   * to several lines: they're found by position.
   */
  refId: number;
  /** A copy, so a new pool can't break the card. */
  puzzle?: Puzzle;
  positionKey: string;
  fen: string;
  answer?: string;
  /** Moves about as good as the answer, in SAN. They count too. */
  alsoGood?: string[];
  fsrs: FsrsState;
  due: number;
};

export type Review = {
  id: number;
  cardId: number;
  grade: 1 | 2 | 3 | 4;
  reviewedAt: number;
};

/** One go at a puzzle from the pool. */
export type PuzzleAttempt = {
  id: number;
  puzzleId: string;
  rating: number;
  topics: Puzzle['topics'];
  /** Found without a wrong move or help. */
  solved: boolean;
  at: number;
};

export type CacheEntry = { key: string; value: unknown; expiresAt: number };

export type SettingEntry = { key: string; value: unknown };

/** A record before Dexie assigns its id. */
export type New<T extends { id: number }> = Omit<T, 'id'> & { id?: number };
