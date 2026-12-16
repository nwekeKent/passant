import type { LevelId, TopicId } from './catalogue';
import { levelOf } from './pool';

/** How many different puzzles were solved, by level and topic. */
export type Solved = {
  level: (level: LevelId) => number;
  topic: (level: LevelId, topic: TopicId) => number;
};

export function countSolved(
  attempts: {
    puzzleId: string;
    rating: number;
    topics: TopicId[];
    solved: boolean;
  }[],
): Solved {
  const counts = new Map<string, number>();
  const counted = new Set<string>();
  const add = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const { puzzleId, rating, topics, solved } of attempts) {
    if (!solved || counted.has(puzzleId)) continue;
    counted.add(puzzleId);
    const level = levelOf(rating);
    add(level);
    for (const topic of topics) add(`${level} ${topic}`);
  }
  return {
    level: (level) => counts.get(level) ?? 0,
    topic: (level, topic) => counts.get(`${level} ${topic}`) ?? 0,
  };
}
