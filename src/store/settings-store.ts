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

type SettingsState = {
  theme: Theme;
  accent: Accent;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: Accent) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      accent: DEFAULT_ACCENT,
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      partialize: ({ theme, accent }) => ({ theme, accent }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>;
        return {
          ...current,
          theme: isTheme(saved.theme) ? saved.theme : current.theme,
          accent: isAccent(saved.accent) ? saved.accent : current.accent,
        };
      },
    },
  ),
);
