import type { LevelId, TopicId } from './catalogue';

export type Puzzle = {
  /** Lichess's id. */
  id: string;
  /** Before the opponent's move that sets the problem. */
  fen: string;
  /** UCI: the opponent's move, the answer, the reply, and so on. */
  moves: string[];
  rating: number;
  topics: TopicId[];
};

/** How many puzzles there are, without loading them. */
export type PoolIndex = {
  total: number;
  levels: Record<LevelId, { total: number; topics: Record<TopicId, number> }>;
};

export type PuzzleFilter = { level: LevelId; topic?: TopicId };
