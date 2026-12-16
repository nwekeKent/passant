import { useId } from 'react';
import {
  DesktopIcon,
  MoonIcon,
  SunIcon,
  type Icon,
} from '@phosphor-icons/react';

import { Card, CardBody, CardHeader } from '@/components/ui/card';
import type { Accent, Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { READER_FONT, useSettingsStore } from '@/store/settings-store';

import { CheckSetting } from './fields';

const THEME_OPTIONS: { value: Theme; label: string; icon: Icon }[] = [
  { value: 'light', label: 'Light', icon: SunIcon },
  { value: 'dark', label: 'Dark', icon: MoonIcon },
  { value: 'system', label: 'System', icon: DesktopIcon },
];

const ACCENT_OPTIONS: { value: Accent; label: string; swatch: string }[] = [
  { value: 'orange', label: 'Burnt orange', swatch: 'bg-swatch-orange' },
  { value: 'ink', label: 'Ink blue', swatch: 'bg-swatch-ink' },
  { value: 'green', label: 'Green', swatch: 'bg-swatch-green' },
  { value: 'brick', label: 'Brick', swatch: 'bg-swatch-brick' },
];

const optionClass =
  'flex h-11 cursor-pointer items-center gap-2.5 rounded-md border border-line-strong bg-card px-3 transition-colors duration-120 ease-out hover:bg-raised has-checked:border-primary has-checked:bg-selection has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary';

export function AppearanceSection() {
  const theme = useSettingsStore((s) => s.theme);
  const accent = useSettingsStore((s) => s.accent);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setAccent = useSettingsStore((s) => s.setAccent);
  const { readerFontSize, setReaderFontSize, coordinates, animation, set } =
    useSettingsStore();
  const fontId = useId();

  return (
    <Card>
      <CardHeader title="Appearance" />
      <CardBody className="flex flex-col gap-6">
        <fieldset>
          <legend className="mb-2 font-medium">Theme</legend>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <label key={value} className={optionClass}>
                <input
                  type="radio"
                  name="theme"
                  value={value}
                  checked={theme === value}
                  onChange={() => setTheme(value)}
                  className="sr-only"
                />
                <Icon size={18} aria-hidden />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-medium">Accent</legend>
          <p className="mb-2 text-meta text-muted-foreground">
            Marks the primary action, the current move and focus.
          </p>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map(({ value, label, swatch }) => (
              <label key={value} className={optionClass}>
                <input
                  type="radio"
                  name="accent"
                  value={value}
                  checked={accent === value}
                  onChange={() => setAccent(value)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn('size-4 rounded-full', swatch)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={fontId} className="font-medium">
            Book text size
          </label>
          <div className="mt-2 flex items-center gap-4">
            <input
              id={fontId}
              type="range"
              min={READER_FONT.min}
              max={READER_FONT.max}
              step={0.5}
              value={readerFontSize}
              aria-valuetext={`${readerFontSize} pixels`}
              onChange={(event) =>
                setReaderFontSize(Number(event.target.value))
              }
              className="h-11 w-full max-w-64 accent-primary"
            />
            <span
              aria-hidden="true"
              className="font-serif"
              style={{ fontSize: readerFontSize }}
            >
              The passed pawn
            </span>
          </div>
          <p className="text-meta text-muted-foreground">
            For EPUB books. PDF pages have their own zoom.
          </p>
        </div>

        <fieldset>
          <legend className="mb-1 font-medium">Board</legend>
          <CheckSetting
            label="Show coordinates"
            checked={coordinates}
            onChange={(coordinates) => set({ coordinates })}
          />
          <CheckSetting
            label="Animate the pieces"
            checked={animation}
            onChange={(animation) => set({ animation })}
          />
        </fieldset>
      </CardBody>
    </Card>
  );
}
