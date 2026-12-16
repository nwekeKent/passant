import { cn } from '@/lib/utils';

import { Board, type BoardShape } from './board';

type MiniBoardProps = {
  fen: string;
  /** What the diagram shows, e.g. "Diagram 34, after 6.Be3". */
  label: string;
  orientation?: 'white' | 'black';
  lastMove?: string;
  shapes?: BoardShape[];
  className?: string;
};

/** Static board for cards and inline diagrams, 96–200 px wide. */
export function MiniBoard({ className, ...props }: MiniBoardProps) {
  return (
    <Board {...props} coordinates={false} className={cn('w-40', className)} />
  );
}
