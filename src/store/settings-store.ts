import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  DEFAULT_ACCENT,
  DEFAULT_THEME,
  isAccent,
  isTheme,
  type Accent,
  type Theme,
} from '@/lib/theme';

/** localStorage key. index.html reads it before first paint to avoid a flash. */
export const SETTINGS_STORAGE_KEY = 'passant-settings';

/** Size of a book's text in pixels (B3). */
export const READER_FONT = { min: 14, max: 20, default: 16.5 };

export const ENGINE_DEPTHS = [14, 18, 22, 26] as const;
export const ENGINE_LINES = [1, 2, 3, 4, 5] as const;
/** Seconds before the engine stops. 0 is no limit. */
export const ENGINE_SECONDS = [2, 4, 8, 15, 30, 0] as const;
/** Best moves drawn on the board while the engine is on. */
export const ENGINE_ARROWS = [0, 1, 2, 3, 4, 5] as const;
export const MAX_THREADS = 16;
/** Cards a day. 0 is no limit. */
export const DAILY_LIMITS = [0, 10, 20, 50, 100] as const;
/** How likely a card should be remembered when it comes back. */
export const RETENTIONS = [0.8, 0.85, 0.9, 0.95] as const;

/** What's kept on this device. */
export type Preferences = {
  theme: Theme;
  accent: Accent;
  readerFontSize: number;
  coordinates: boolean;
  animation: boolean;
  engineDepth: number;
  engineSeconds: number;
  engineLines: number;
  engineArrows: number;
  /** 0 chooses for this device. */
  engineThreads: number;
  /** Ask Lichess whether it has a deeper evaluation. */
  cloudEval: boolean;
  dailyLimit: number;
  retention: number;
};

export const DEFAULT_PREFERENCES: Preferences = {
  theme: DEFAULT_THEME,
  accent: DEFAULT_ACCENT,
  readerFontSize: READER_FONT.default,
  coordinates: true,
  animation: true,
  engineDepth: 22,
  engineSeconds: 8,
  engineLines: 3,
  engineArrows: 3,
  engineThreads: 0,
  cloudEval: true,
  dailyLimit: 0,
  retention: 0.9,
};

const isBoolean = (value: unknown) => typeof value === 'boolean';
const oneOf = (allowed: readonly number[]) => (value: unknown) =>
  allowed.includes(value as number);

const VALID: Record<keyof Preferences, (value: unknown) => boolean> = {
  theme: isTheme,
  accent: isAccent,
  readerFontSize: (v) =>
    typeof v === 'number' && v >= READER_FONT.min && v <= READER_FONT.max,
  coordinates: isBoolean,
  animation: isBoolean,
  engineDepth: oneOf(ENGINE_DEPTHS),
  engineSeconds: oneOf(ENGINE_SECONDS),
  engineLines: oneOf(ENGINE_LINES),
  engineArrows: oneOf(ENGINE_ARROWS),
  engineThreads: (v) =>
    Number.isInteger(v) && (v as number) >= 0 && (v as number) <= MAX_THREADS,
  cloudEval: isBoolean,
  dailyLimit: oneOf(DAILY_LIMITS),
  retention: oneOf(RETENTIONS),
};
const KEYS = Object.keys(VALID) as (keyof Preferences)[];

/** Only known settings with values that make sense. */
function pickValid(saved: Record<string, unknown>): Partial<Preferences> {
  return Object.fromEntries(
    KEYS.filter((key) => VALID[key](saved[key])).map((key) => [
      key,
      saved[key],
    ]),
  );
}

type SettingsState = Preferences & {
  setTheme: (theme: Theme) => void;
  setAccent: (accent: Accent) => void;
  setReaderFontSize: (size: number) => void;
  /** Change settings. Values that aren't valid are ignored. */
  set: (changes: Partial<Preferences>) => void;
  reset: () => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setReaderFontSize: (size) =>
        set({
          readerFontSize: Math.min(
            READER_FONT.max,
            Math.max(READER_FONT.min, size),
          ),
        }),
      set: (changes) => set(pickValid(changes)),
      reset: () => set(DEFAULT_PREFERENCES),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      partialize: (state) => pickValid(state) as Preferences,
      merge: (persisted, current) => ({
        ...current,
        ...pickValid((persisted ?? {}) as Record<string, unknown>),
      }),
    },
  ),
);
