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

type SettingsState = {
  theme: Theme;
  accent: Accent;
  readerFontSize: number;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: Accent) => void;
  setReaderFontSize: (size: number) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      accent: DEFAULT_ACCENT,
      readerFontSize: READER_FONT.default,
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setReaderFontSize: (size) =>
        set({
          readerFontSize: Math.min(
            READER_FONT.max,
            Math.max(READER_FONT.min, size),
          ),
        }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      partialize: ({ theme, accent, readerFontSize }) => ({
        theme,
        accent,
        readerFontSize,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          theme: isTheme(saved.theme) ? saved.theme : current.theme,
          accent: isAccent(saved.accent) ? saved.accent : current.accent,
          readerFontSize:
            typeof saved.readerFontSize === 'number' &&
            saved.readerFontSize >= READER_FONT.min &&
            saved.readerFontSize <= READER_FONT.max
              ? saved.readerFontSize
              : current.readerFontSize,
        };
      },
    },
  ),
);
