import { Link } from '@tanstack/react-router';

import { buttonVariants } from '@/components/ui/button';
import { LEVELS, TOPIC_GROUPS, type LevelId } from '@/lib/puzzles';
import { cn } from '@/lib/utils';

import { usePuzzleHistory, usePuzzleIndex } from '../api';

/** Choose a level, then every topic at it or just one (P1). */
export function PuzzlePicker({ level: chosen }: { level?: LevelId }) {
  const index = usePuzzleIndex();
  const history = usePuzzleHistory();
  if (index.isError) {
    return (
      <p role="alert" className="text-error">
        ✗ The puzzles couldn't be loaded. Reload the page to try again.
      </p>
    );
  }
  if (!index.data || !history) return null;
  const level = chosen ?? history.lastLevel ?? 'beginner';
  const { total, topics } = index.data.levels[level];
  const { solved } = history;

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Level" className="flex flex-wrap gap-1.5">
        {LEVELS.map(({ id, name, range }) => (
          <Link
            key={id}
            to="/study"
            search={{ level: id }}
            replace
            resetScroll={false}
            activeOptions={{ exact: true }}
            aria-current={id === level ? 'true' : undefined}
            className={cn(
              'flex min-h-11 flex-col justify-center rounded-md border border-line-strong bg-card px-3.5 py-1.5 hover:bg-raised',
              id === level && 'border-primary bg-selection',
            )}
          >
            <span className="font-semibold">{name}</span>
            <span className="text-meta text-dim">{range}</span>
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link
          to="/study/puzzles"
          search={{ level }}
          className={buttonVariants({ variant: 'primary' })}
        >
          Solve a mix
        </Link>
        <p className="text-dim">
          {solved.level(level)} of {total.toLocaleString('en')} solved at this
          level
        </p>
      </div>

      {TOPIC_GROUPS.map((group) => (
        <section key={group.name}>
          <h3 className="mb-2 eyebrow text-muted-foreground">{group.name}</h3>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2">
            {group.topics
              .filter(({ id }) => topics[id] > 0)
              .map(({ id, name }) => (
                <li key={id}>
                  <Link
                    to="/study/puzzles"
                    search={{ level, topic: id }}
                    className="flex min-h-14 flex-col justify-center rounded-md border border-line bg-card px-3.5 py-2 hover:bg-raised"
                  >
                    <span className="font-semibold">{name}</span>
                    <span className="text-meta text-dim">
                      {solved.topic(level, id)} of{' '}
                      {topics[id].toLocaleString('en')} solved
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
