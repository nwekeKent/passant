import { Card, CardBody, CardHeader } from '@/components/ui/card';
import {
  DAILY_LIMITS,
  RETENTIONS,
  useSettingsStore,
} from '@/store/settings-store';

import { SelectSetting } from './fields';

export function StudySection() {
  const { dailyLimit, retention, set } = useSettingsStore();
  return (
    <Card>
      <CardHeader title="Study" />
      <CardBody className="flex flex-col gap-5">
        <SelectSetting
          label="Cards a day"
          hint="What's left over stays due for the next day."
          value={dailyLimit}
          options={DAILY_LIMITS.map((value) => ({
            value,
            label: value ? `Up to ${value}` : 'No limit',
          }))}
          onChange={(dailyLimit) => set({ dailyLimit })}
        />
        <SelectSetting
          label="How much to remember"
          hint="Higher brings cards back sooner, so there's more to review."
          value={retention}
          options={RETENTIONS.map((value) => ({
            value,
            label: `${Math.round(value * 100)}%`,
          }))}
          onChange={(retention) => set({ retention })}
        />
      </CardBody>
    </Card>
  );
}
