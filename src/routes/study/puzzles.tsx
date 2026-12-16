import { createFileRoute } from '@tanstack/react-router';

import { PuzzlesPage } from '@/features/study/pages';
import { LEVELS, TOPICS, type PuzzleFilter } from '@/lib/puzzles';

export const Route = createFileRoute('/study/puzzles')({
  validateSearch: (search): PuzzleFilter => {
    const topic = TOPICS.find((t) => t.id === search.topic)?.id;
    return {
      level: LEVELS.find((l) => l.id === search.level)?.id ?? 'beginner',
      ...(topic && { topic }),
    };
  },
  component: Puzzles,
});

function Puzzles() {
  return <PuzzlesPage {...Route.useSearch()} />;
}
