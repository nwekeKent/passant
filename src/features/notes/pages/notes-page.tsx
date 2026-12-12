import { PageHeader } from '@/components/layouts/page-header';
import { PagePlaceholder } from '@/components/layouts/page-placeholder';

export function NotesPage() {
  return (
    <>
      <PageHeader title="Notes" />
      <PagePlaceholder phase="Phase 4">
        Every position you save, with its note, tags and arrows, by tag and by
        book.
      </PagePlaceholder>
    </>
  );
}
