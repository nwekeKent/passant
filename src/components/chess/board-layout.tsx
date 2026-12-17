import type { CSSProperties, ReactNode } from 'react';

import { cn } from '@/lib/utils';

type BoardLayoutProps = {
  /** The board, with the evaluation bar beside it. */
  board: ReactNode;
  /** Space the evaluation bar takes beside the board, in pixels. */
  beside?: number;
  /** Right under the board on a phone; in the side panel on wide screens. */
  controls?: ReactNode;
  /** Whether the controls go above or below the panels on wide screens. */
  controlsAt?: 'top' | 'bottom';
  /** The side panels. */
  children?: ReactNode;
};

/**
 * A board as big as the window allows, beside a panel of the same height
 * (DESIGN_SYSTEM.md §5.2). It fills what its parent has left, so put it
 * straight into the page. One column below 1024 px.
 */
export function BoardLayout({
  board,
  beside = 0,
  controls,
  controlsAt = 'bottom',
  children,
}: BoardLayoutProps) {
  return (
    <div className="p-4 sm:p-6 lg:@container-[size] lg:min-h-[480px] lg:shrink-0 lg:grow lg:basis-0 lg:px-5 lg:py-4">
      <div
        style={{ '--beside': `${beside}px` } as CSSProperties}
        className={cn(
          'grid gap-[22px] lg:h-full lg:gap-x-5 lg:gap-y-3',
          'lg:grid-cols-[min(100cqw-340px,100cqh+var(--beside))_minmax(0,560px)]',
          controlsAt === 'bottom'
            ? 'lg:grid-rows-[minmax(0,1fr)_auto]'
            : 'lg:grid-rows-[auto_minmax(0,1fr)]',
        )}
      >
        <div className="min-w-0 lg:row-span-2">{board}</div>
        <div
          className={cn(
            'flex min-w-0 flex-col gap-3 max-lg:-mt-2.5 lg:col-start-2',
            controlsAt === 'bottom' ? 'lg:row-start-2' : 'lg:row-start-1',
          )}
        >
          {controls}
        </div>
        <div
          className={cn(
            'relative flex min-w-0 flex-col gap-[18px] lg:col-start-2 lg:gap-3',
            // Room for focus rings, which scrolling would cut off.
            'lg:-m-1 lg:overflow-y-auto lg:p-1',
            controlsAt === 'bottom' ? 'lg:row-start-1' : 'lg:row-start-2',
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
