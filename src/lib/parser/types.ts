import type { MoveTree } from '@/lib/chess/move-tree';

export type TokenStatus =
  | 'move'
  | 'number'
  | 'nag'
  | 'prose'
  /** A move mentioned in a sentence. Legal here, but not part of the line. */
  | 'hint'
  | 'skipped'
  | 'unreadable'
  | 'waiting';

export type ParsedToken = {
  /** As pasted. */
  text: string;
  /** Offsets into the raw text. `start` also identifies the token in fixes. */
  start: number;
  end: number;
  status: TokenStatus;
  /** 0 on the main line, 1 inside a variation, and so on. */
  depth: number;
  san?: string;
  nodeId?: string;
  /** Why it was read this way: "joined “ex f4”", "looks like a page number". */
  note?: string;
  /** Legal moves that look like an unreadable token. Offered, never applied. */
  suggestions?: string[];
  /** The text is fine, but the move before it isn't there. */
  missing?: boolean;
  /** The line starts somewhere else than the board: it needs a position. */
  wrongStart?: boolean;
  /**
   * Hints: the move as UCI, the node whose position it's meant in, and the
   * position it leads to.
   */
  hint?: { uci: string; at: string | null; fen: string };
};

export type StartSource = 'initial' | 'fen' | 'setup' | 'continued';

export type ParseOptions = {
  startFen?: string;
  /**
   * Where the start came from. The move counter of a typed FEN or a set-up
   * board is rarely right, so there the text's own numbering is used.
   */
  source?: StartSource;
  /**
   * The reader's answers by token `start`: the move or moves that belong
   * there, or null for "this isn't a move".
   */
  fixes?: Record<number, string | null>;
};

export type ParseResult = {
  tokens: ParsedToken[];
  tree: MoveTree;
  /** Index of the first unreadable token. */
  firstProblem?: number;
  /** Page numbers found, in order. */
  pages: number[];
};
