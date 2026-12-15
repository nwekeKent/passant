import type { Book } from '@/lib/db';
import { cn } from '@/lib/utils';

const COLORS = [
  'bg-cover-1',
  'bg-cover-2',
  'bg-cover-3',
  'bg-cover-4',
  'bg-cover-5',
  'bg-cover-6',
];

/** Cover made from the title, for books that have none of their own. */
export function BookCover({
  book,
  className,
}: {
  book: Pick<Book, 'title' | 'author' | 'coverColor' | 'progress'>;
  className?: string;
}) {
  const { pct } = book.progress;
  return (
    <div
      aria-hidden
      className={cn(
        'relative flex aspect-[3/4] flex-col overflow-hidden rounded-sm py-4 pr-3 pl-5 text-on-cover shadow-[inset_7px_0_0_rgb(0_0_0/.22)]',
        COLORS[book.coverColor % COLORS.length],
        className,
      )}
    >
      <span className="line-clamp-5 font-serif text-[16px] leading-snug font-semibold break-words">
        {book.title}
      </span>
      {book.author && (
        <span className="mt-auto truncate text-meta">{book.author}</span>
      )}
      {pct > 0 && (
        <span
          className="absolute bottom-0 left-0 h-1 bg-primary"
          style={{ width: `${pct}%` }}
        />
      )}
    </div>
  );
}
