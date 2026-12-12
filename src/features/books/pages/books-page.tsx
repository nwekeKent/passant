import { PageHeader } from '@/components/layouts/page-header';
import { PagePlaceholder } from '@/components/layouts/page-placeholder';

export function BooksPage() {
  return (
    <>
      <PageHeader title="Books" />
      <PagePlaceholder phase="Phase 2">
        Your shelf. Open an EPUB or paste moves from a PDF, and every move
        becomes clickable.
      </PagePlaceholder>
    </>
  );
}
