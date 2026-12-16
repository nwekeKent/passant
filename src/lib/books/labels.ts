import type { Book, Example } from '@/lib/db';

export function exampleTitle({ label, order }: Example): string {
  return label || `Example ${order + 1}`;
}

/** "Page 87", or "Section 4" in an EPUB, which has no pages. */
export function pageLabel({ format }: Pick<Book, 'format'>, page: number) {
  return `${format === 'epub' ? 'Section' : 'Page'} ${page}`;
}
