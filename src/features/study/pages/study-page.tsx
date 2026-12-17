import { PageHeader } from '@/components/layouts/page-header';
import type { LevelId } from '@/lib/puzzles';

import { DueToday } from '../components/due-today';
import { OpeningsSection } from '../components/openings-section';
import { PuzzlePicker } from '../components/puzzle-picker';

export function StudyPage({ level }: { level?: LevelId }) {
  return (
    <>
      <PageHeader title="Study" />
      <div className="flex max-w-5xl flex-col gap-8 p-6 desk:p-7">
        <DueToday />
        <OpeningsSection />
        <section aria-labelledby="puzzles">
          <h2
            id="puzzles"
            className="mb-4 font-serif text-[18px] font-semibold"
          >
            Puzzles
          </h2>
          <PuzzlePicker level={level} />
        </section>
      </div>
    </>
  );
}
