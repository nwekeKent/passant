import { createFileRoute } from '@tanstack/react-router';

import { StudyPage } from '@/features/study';
import { LEVELS, type LevelId } from '@/lib/puzzles';

export const Route = createFileRoute('/study/')({
  validateSearch: (search): { level?: LevelId } => {
    const level = LEVELS.find((l) => l.id === search.level)?.id;
    return level ? { level } : {};
  },
  component: Study,
});

function Study() {
  return <StudyPage level={Route.useSearch().level} />;
}
