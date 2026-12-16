import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { LEVELS, TOPICS, type PuzzleFilter } from '@/lib/puzzles';

import { usePuzzleHistory, usePuzzles } from '../api';
import { PuzzleRun } from '../components/puzzle-run';

export function PuzzlesPage({ level, topic: topicId }: PuzzleFilter) {
  const puzzles = usePuzzles(level);
  const history = usePuzzleHistory();
  const topic = TOPICS.find((t) => t.id === topicId);
  return (
    <>
      <PageHeader
        title={topic ? topic.name : 'Mixed puzzles'}
        breadcrumb={
          <>
            <Link to="/study" search={{ level }} className="hover:underline">
              Study
            </Link>
            {` · ${LEVELS.find((l) => l.id === level)!.name}`}
          </>
        }
      />
      {puzzles.isError && (
        <p role="alert" className="p-6 text-error desk:p-7">
          ✗ The puzzles couldn't be loaded. Reload the page to try again.
        </p>
      )}
      {puzzles.data && history && (
        <PuzzleRun
          key={`${level} ${topicId}`}
          puzzles={puzzles.data}
          topic={topic}
          seen={history.seen}
        />
      )}
    </>
  );
}
