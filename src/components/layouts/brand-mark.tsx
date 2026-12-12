import { cn } from '@/lib/utils';

/** Placeholder logo: a 2×2 corner of a board, drawn from board tokens. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn('size-5 shrink-0 rounded-[3px]', className)}
    >
      <rect width="10" height="10" className="fill-board-light" />
      <rect x="10" width="10" height="10" className="fill-board-dark" />
      <rect y="10" width="10" height="10" className="fill-board-dark" />
      <rect x="10" y="10" width="10" height="10" className="fill-board-light" />
    </svg>
  );
}
