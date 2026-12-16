import type { TopicId } from './catalogue';
import type { Puzzle } from './types';

/**
 * The next puzzle to show: one not seen yet, at random, or else the one tried
 * longest ago. `seen` has when each was last tried.
 */
export function nextPuzzle(
  puzzles: Puzzle[],
  seen: ReadonlyMap<string, number>,
  { topic, not }: { topic?: TopicId; not?: string } = {},
  random: () => number = Math.random,
): Puzzle | undefined {
  const fitting = puzzles.filter((p) => !topic || p.topics.includes(topic));
  const others = fitting.filter((p) => p.id !== not);
  const fresh = others.filter((p) => !seen.has(p.id));
  if (fresh.length > 0) return fresh[Math.floor(random() * fresh.length)];
  // Only the current one left: show it again rather than nothing.
  return (others.length > 0 ? others : fitting).reduce<Puzzle | undefined>(
    (oldest, p) =>
      !oldest || seen.get(p.id)! < seen.get(oldest.id)! ? p : oldest,
    undefined,
  );
}
