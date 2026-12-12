import { PageHeader } from '@/components/layouts/page-header';
import { PagePlaceholder } from '@/components/layouts/page-placeholder';

export function AnalysisPage() {
  return (
    <>
      <PageHeader title="Analysis" />
      <PagePlaceholder phase="Phase 1">
        Paste a PGN, step through it with the keyboard, and turn the engine on
        when you want it.
      </PagePlaceholder>
    </>
  );
}
