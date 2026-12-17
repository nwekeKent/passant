import { Link } from '@tanstack/react-router';

import { buttonVariants } from '@/components/ui/button';

import { useLines } from '../api';
import { LineList } from './line-list';

const SHOWN = 5;

/** The lines you're learning, and the way to choose more (S5). */
export function OpeningsSection() {
  const lines = useLines();
  if (!lines) return null;
  return (
    <section aria-labelledby="openings">
      <h2 id="openings" className="mb-4 font-serif text-[18px] font-semibold">
        Openings
      </h2>
      <div className="flex flex-col items-start gap-4">
        {lines.length > 0 ? (
          <div className="w-full">
            <LineList lines={lines.slice(0, SHOWN)} />
          </div>
        ) : (
          <p className="max-w-prose text-dim">
            Learn an opening line by line. Go through the moves, play them from
            memory, and they come back as practice cards.
          </p>
        )}
        <Link to="/study/openings" className={buttonVariants()}>
          {lines.length > SHOWN
            ? `See all ${lines.length} lines, or choose another`
            : lines.length > 0
              ? 'Choose another opening'
              : 'Choose an opening'}
        </Link>
      </div>
    </section>
  );
}
