import type { Book } from '@/lib/db';

/** "Page 87", or "Section 4" in an EPUB, which has no pages. */
export function pageLabel({ format }: Pick<Book, 'format'>, page: number) {
  return `${format === 'epub' ? 'Section' : 'Page'} ${page}`;
}
