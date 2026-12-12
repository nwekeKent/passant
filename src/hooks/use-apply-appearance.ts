import { useEffect } from 'react';

import { applyAppearance, resolveTheme } from '@/lib/theme';
import { useSettingsStore } from '@/store/settings-store';

import { useMediaQuery } from './use-media-query';

/** Keeps <html> in step with the theme and accent settings. */
export function useApplyAppearance() {
  const theme = useSettingsStore((s) => s.theme);
  const accent = useSettingsStore((s) => s.accent);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolved = resolveTheme(theme, prefersDark);

  useEffect(() => {
    applyAppearance(document.documentElement, { theme: resolved, accent });
    const bg = getComputedStyle(document.documentElement)
      .getPropertyValue('--bg')
      .trim();
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', bg);
  }, [resolved, accent]);

  return resolved;
}
