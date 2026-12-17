import {
  BookOpenIcon,
  CheckIcon,
  StarIcon,
  ThumbsUpIcon,
  type Icon,
} from '@phosphor-icons/react';

import type { MoveLabel } from '@/lib/review/classify';
import { cn } from '@/lib/utils';

const BADGES: Record<MoveLabel, { icon: Icon | string; className: string }> = {
  book: { icon: BookOpenIcon, className: 'bg-dim text-background' },
  best: { icon: StarIcon, className: 'bg-ok text-background' },
  excellent: { icon: ThumbsUpIcon, className: 'bg-ok text-background' },
  good: { icon: CheckIcon, className: 'bg-ok text-background' },
  inaccuracy: { icon: '?!', className: 'bg-mark-inaccuracy text-on-mark' },
  mistake: { icon: '?', className: 'bg-mark-mistake text-on-mark' },
  blunder: { icon: '??', className: 'bg-mark-blunder text-on-mark-blunder' },
};

/**
 * What a review thought of a move, as a small round sign. As big as its
 * `className` makes it. Say the same in words beside it: it's hidden from
 * screen readers.
 */
export function MoveBadge({
  label,
  className,
}: {
  label: MoveLabel;
  className?: string;
}) {
  const { icon: Sign, className: colour } = BADGES[label];
  return (
    <span
      aria-hidden
      data-badge={label}
      className={cn(
        'inline-grid aspect-square shrink-0 place-items-center rounded-full',
        colour,
        className,
      )}
    >
      {typeof Sign === 'string' ? (
        <svg viewBox="0 0 24 24" className="size-full">
          <text
            x="12"
            y="12.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="currentColor"
            className="font-mono font-bold"
            fontSize="15"
          >
            {Sign}
          </text>
        </svg>
      ) : (
        <Sign
          weight={Sign === CheckIcon ? 'bold' : 'fill'}
          className="size-[62%]"
        />
      )}
    </span>
  );
}
