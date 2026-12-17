import type { ButtonHTMLAttributes, Ref } from 'react';

import { cn } from '@/lib/utils';

export type MoveTokenState =
  | 'current'
  | 'played'
  | 'ahead'
  | 'hidden'
  | 'variation'
  | 'unreadable'
  | 'hint';

const STATE_CLASSES: Record<MoveTokenState, string> = {
  // See-through, so a review's colour still shows.
  current: 'bg-primary/12 text-foreground inset-ring-2 inset-ring-primary',
  played: 'text-dim hover:bg-selection',
  ahead: 'text-muted-foreground hover:bg-selection',
  hidden: 'bg-raised text-muted-foreground hover:bg-selection',
  // With the ink accent, blue is taken: variations go brown and dotted (§2.5).
  variation:
    'text-info hover:bg-selection in-data-[accent=ink]:text-dim in-data-[accent=ink]:underline in-data-[accent=ink]:decoration-dotted',
  unreadable:
    'text-error underline decoration-dotted decoration-2 underline-offset-4 hover:bg-selection',
  hint: 'text-primary underline decoration-primary/50 decoration-1 underline-offset-4 hover:bg-selection',
};

/** What a review thought of a move. */
export type MoveMark = 'inaccuracy' | 'mistake' | 'blunder';

const MARKS: Record<
  MoveMark,
  { glyph: string; className: string; sign: string }
> = {
  inaccuracy: {
    glyph: '?!',
    className: 'text-inaccuracy',
    sign: 'bg-mark-inaccuracy text-on-mark',
  },
  mistake: {
    glyph: '?',
    className: 'text-mistake',
    sign: 'bg-mark-mistake text-on-mark',
  },
  blunder: {
    glyph: '??',
    className: 'text-blunder',
    sign: 'bg-mark-blunder text-on-mark-blunder',
  },
};

type MoveTokenProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> & {
  state: MoveTokenState;
  /** The move as shown: "Be3". Ignored when hidden. */
  san: string;
  /** "6." or "6…", part of the token so it never wraps away from it. */
  number?: string;
  /** The number is written beside the move already: only read it out. */
  quietNumber?: boolean;
  /** Annotation glyphs after the move: "!?", "±". */
  glyphs?: string;
  mark?: MoveMark;
  /** The engine disagrees here. Pass it only once the move is reached. */
  flagged?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

/** One clickable move, in book text or a move list. */
export function MoveToken({
  state,
  san,
  number,
  quietNumber,
  glyphs,
  mark,
  flagged = false,
  className,
  ...props
}: MoveTokenProps) {
  const hidden = state === 'hidden';
  return (
    <button
      type="button"
      aria-current={state === 'current' ? 'true' : undefined}
      className={cn(
        'rounded-sm px-1 py-px font-mono text-notation font-semibold whitespace-nowrap select-text',
        STATE_CLASSES[state],
        mark && MARKS[mark].className,
        flagged && state !== 'current' && 'inset-ring inset-ring-info',
        className,
      )}
      {...props}
    >
      {quietNumber ? (
        <span className="sr-only select-none">{number}</span>
      ) : (
        number
      )}
      {hidden ? '?' : san}
      {!hidden && glyphs}
      {mark && (
        <>
          <span
            className={cn('ml-1 rounded-sm px-1 text-data', MARKS[mark].sign)}
          >
            {MARKS[mark].glyph}
          </span>
          <span className="sr-only select-none"> ({mark})</span>
        </>
      )}
      {state === 'unreadable' && (
        <span className="sr-only select-none"> (unreadable)</span>
      )}
      {flagged && (
        <span className="sr-only select-none"> (engine disagrees)</span>
      )}
    </button>
  );
}
