import type { MoveLabel } from '@/lib/review/classify';
import { cn } from '@/lib/utils';

import { MoveBadge } from './move-badge';

const VERDICTS: Record<MoveLabel, { text: string; className?: string }> = {
  book: { text: 'Book move' },
  best: { text: 'Best move', className: 'text-ok' },
  excellent: { text: 'Excellent', className: 'text-ok' },
  good: { text: 'Good' },
  inaccuracy: { text: 'Inaccuracy', className: 'text-inaccuracy' },
  mistake: { text: 'Mistake', className: 'text-mistake' },
  blunder: { text: 'Blunder', className: 'text-blunder' },
};

type MoveVerdictProps = {
  label: MoveLabel;
  /** "12…Nf6" */
  move: string;
  /** The engine's choice in SAN, if it was something else. */
  better?: string;
  /** The review can't tell the best move from others as good. */
  bestUnknown?: boolean;
};

/** What a review thought of the move just played. */
export function MoveVerdict({
  label,
  move,
  better,
  bestUnknown,
}: MoveVerdictProps) {
  const { className, ...verdict } = VERDICTS[label];
  const text =
    bestUnknown && label === 'excellent' ? 'Best or excellent' : verdict.text;
  return (
    <p>
      <MoveBadge label={label} className="mr-1.5 w-5 align-[-4px]" />
      <span className="font-mono font-semibold">{move}</span>{' '}
      <span className={cn('font-semibold', className)}>{text}</span>
      {better && label !== 'book' && (
        <span className="text-dim">
          {' · '}Engine's choice:{' '}
          <span className="font-mono font-semibold text-foreground">
            {better}
          </span>
        </span>
      )}
    </p>
  );
}
