import { PageHeader } from '@/components/layouts/page-header';

import { AppearanceSection, DataSection, SampleSection } from '../components';

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-2xl flex-col gap-[18px] p-6 desk:p-7">
        <AppearanceSection />
        <SampleSection />
        <DataSection />
      </div>
    </>
  );
}
