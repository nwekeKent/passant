import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { chooseBuild, maxThreads } from '@/lib/engine/load';
import {
  ENGINE_ARROWS,
  ENGINE_DEPTHS,
  ENGINE_LINES,
  ENGINE_SECONDS,
  useSettingsStore,
} from '@/store/settings-store';

import { CheckSetting, SelectSetting } from './fields';

const DEPTH_WORDS: Record<(typeof ENGINE_DEPTHS)[number], string> = {
  14: 'quick',
  18: 'balanced',
  22: 'thorough',
  26: 'slow',
};

export function EngineSection() {
  const {
    engineDepth,
    engineSeconds,
    engineLines,
    engineArrows,
    engineThreads,
    cloudEval,
    set,
  } = useSettingsStore();
  const most = maxThreads(globalThis);
  const automatic = chooseBuild(globalThis).threads;

  return (
    <Card>
      <CardHeader title="Engine" />
      <CardBody className="flex flex-col gap-5">
        <p className="text-dim">
          Stockfish runs on this device and stays off until you turn it on.
        </p>
        <SelectSetting
          label="Depth"
          hint="How far ahead it looks before it stops."
          value={engineDepth}
          options={ENGINE_DEPTHS.map((value) => ({
            value,
            label: `${value} (${DEPTH_WORDS[value]})`,
          }))}
          onChange={(engineDepth) => set({ engineDepth })}
        />
        <SelectSetting
          label="Stop after"
          hint="It stops at the depth above or after this long, whichever comes first."
          value={engineSeconds}
          options={ENGINE_SECONDS.map((value) => ({
            value,
            label: value ? `${value} seconds` : 'No limit',
          }))}
          onChange={(engineSeconds) => set({ engineSeconds })}
        />
        <SelectSetting
          label="Lines"
          hint="How many of the best moves it shows."
          value={engineLines}
          options={ENGINE_LINES.map((value) => ({
            value,
            label: String(value),
          }))}
          onChange={(engineLines) => set({ engineLines })}
        />
        <SelectSetting
          label="Arrows"
          hint="How many of the best moves it draws on the board."
          value={engineArrows}
          options={ENGINE_ARROWS.map((value) => ({
            value,
            label: value ? String(value) : 'None',
          }))}
          onChange={(engineArrows) => set({ engineArrows })}
        />
        <SelectSetting
          label="Threads"
          hint={
            most > 1
              ? 'Multi-threading is on. More threads are faster and use more battery.'
              : 'Multi-threading is off: this browser or device gives the engine one thread.'
          }
          value={Math.min(engineThreads, most)}
          disabled={most === 1}
          options={[
            { value: 0, label: `Automatic (${automatic})` },
            ...Array.from({ length: most }, (_, i) => ({
              value: i + 1,
              label: String(i + 1),
            })),
          ]}
          onChange={(engineThreads) => set({ engineThreads })}
        />
        <CheckSetting
          label="Check Lichess for a deeper evaluation"
          hint="Sends the position on the board to lichess.org while the engine is on. Needs a connection."
          checked={cloudEval}
          onChange={(cloudEval) => set({ cloudEval })}
        />
      </CardBody>
    </Card>
  );
}
