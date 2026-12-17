import { PageHeader } from '@/components/layouts/page-header';
import { PlayersSection } from '@/features/games';

import {
  AboutSection,
  AppearanceSection,
  DataSection,
  EngineSection,
  SampleSection,
  StudySection,
} from '../components';

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-2xl flex-col gap-[18px] p-6 desk:p-7">
        <AppearanceSection />
        <EngineSection />
        <StudySection />
        <PlayersSection />
        <DataSection />
        <SampleSection />
        <AboutSection />
      </div>
    </>
  );
}
