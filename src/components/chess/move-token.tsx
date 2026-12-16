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
  current: 'bg-primary text-primary-foreground',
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

type MoveTokenProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> & {
  state: MoveTokenState;
  /** The move as shown: "Be3". Ignored when hidden. */
  san: string;
  /** "6." or "6…", part of the token so it never wraps away from it. */
  number?: string;
  /** Annotation glyphs after the move: "!?", "±". */
  glyphs?: string;
  /** The engine disagrees here. Pass it only once the move is reached. */
  flagged?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

/** One clickable move, in book text or a move list. */
export function MoveToken({
  state,
  san,
  number,
  glyphs,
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
        flagged && 'inset-ring inset-ring-info',
        className,
      )}
      {...props}
    >
      {number}
      {hidden ? '?' : san}
      {!hidden && glyphs}
      {state === 'unreadable' && (
        <span className="sr-only select-none"> (unreadable)</span>
      )}
      {flagged && (
        <span className="sr-only select-none"> (engine disagrees)</span>
      )}
    </button>
  );
}
