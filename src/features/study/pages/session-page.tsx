import { useState } from 'react';
import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';

import { useCardNote, useDueCards } from '../api';
import { CardReview } from '../components/card-review';

/** Today's cards, one at a time (S1). */
export function SessionPage() {
  const due = useDueCards();
  // A graded card leaves the queue, so what's gone has been done.
  const [seen, setSeen] = useState<{ first: number; left: number }>();
  const left = due?.length;
  if (left !== undefined && left !== seen?.left) {
    setSeen({ first: Math.max(seen?.first ?? left, left), left });
  }
  const card = due?.[0];
  const note = useCardNote(card);
  if (!due || !seen) return null;
  const done = seen.first - due.length;

  return (
    <>
      <PageHeader
        title="Study session"
        breadcrumb={
          <Link to="/study" className="hover:underline">
            Study
          </Link>
        }
        actions={
          card && (
            <>
              <span className="font-mono text-data text-dim">
                {done + 1} / {seen.first}
              </span>
              <Link to="/study" className={buttonVariants()}>
                End session
              </Link>
            </>
          )
        }
      />
      {card && note !== undefined && (
        <CardReview
          key={card.id}
          card={card}
          note={note}
          takeFocus={done > 0}
        />
      )}
      {!card && (
        <div className="p-6 desk:p-7">
          <h2 className="font-serif text-[18px] font-semibold">
            {done > 0 ? 'Done for today' : 'Nothing due today'}
          </h2>
          <p className="mt-1 mb-5 text-dim">
            {done > 0
              ? `You went through ${done} ${done === 1 ? 'card' : 'cards'}. The ones you graded come back when they're due.`
              : 'Positions you save, openings you learn and puzzles you miss come back here.'}
          </p>
          <Link to="/study" className={buttonVariants({ variant: 'primary' })}>
            Solve some puzzles
          </Link>
        </div>
      )}
    </>
  );
}
