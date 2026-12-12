import { PageHeader } from '@/components/layouts/page-header';
import { PagePlaceholder } from '@/components/layouts/page-placeholder';

export function StudyPage() {
  return (
    <>
      <PageHeader title="Study" />
      <PagePlaceholder phase="Phase 5">
        Positions you save come back on a schedule: find the move, or recall the
        note.
      </PagePlaceholder>
    </>
  );
}
