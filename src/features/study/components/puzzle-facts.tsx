import { Tag } from '@/components/ui/tag';
import { LEVELS, levelOf, TOPICS, type Puzzle } from '@/lib/puzzles';

/** Topics and rating. They're hints, so only for a finished puzzle. */
export function PuzzleFacts({ puzzle }: { puzzle: Puzzle }) {
  const level = LEVELS.find((l) => l.id === levelOf(puzzle.rating))!;
  return (
    <>
      <ul aria-label="Topics" className="flex flex-wrap gap-1.5">
        {TOPICS.filter((t) => puzzle.topics.includes(t.id)).map((topic) => (
          <li key={topic.id}>
            <Tag>{topic.name}</Tag>
          </li>
        ))}
      </ul>
      <p className="text-dim">
        {level.name}, rated{' '}
        <span className="font-mono text-data">{puzzle.rating}</span>
      </p>
    </>
  );
}
