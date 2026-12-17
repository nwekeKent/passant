import { Link } from '@tanstack/react-router';

import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { useDueCards } from '../api';
import { describeDue } from '../lib/describe-due';

/** What's due, and the way into the session. */
export function DueToday() {
  const due = useDueCards();
  if (!due) return null;
  return (
    <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
      <div className="min-w-0 flex-1">
        <h2 className="font-serif text-[18px] font-semibold">
          {due.length === 0 ? 'Nothing due today' : `${due.length} due today`}
        </h2>
        <p className="mt-0.5 text-dim">
          {due.length === 0
            ? 'Positions you save, openings you learn and puzzles you miss come back here.'
            : describeDue(due)}
        </p>
      </div>
      {due.length > 0 && (
        <Link
          to="/study/session"
          className={buttonVariants({ variant: 'primary' })}
        >
          Start studying
        </Link>
      )}
    </Card>
  );
}
