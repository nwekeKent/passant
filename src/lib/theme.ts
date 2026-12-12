export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];

export const ACCENTS = ['orange', 'ink', 'green', 'brick'] as const;
export type Accent = (typeof ACCENTS)[number];

export type ResolvedTheme = Exclude<Theme, 'system'>;

export const DEFAULT_THEME: Theme = 'light';
export const DEFAULT_ACCENT: Accent = 'orange';

export function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme);
}

export function isAccent(value: unknown): value is Accent {
  return ACCENTS.includes(value as Accent);
}

export function resolveTheme(
  theme: Theme,
  prefersDark: boolean,
): ResolvedTheme {
  if (theme === 'system') return prefersDark ? 'dark' : 'light';
  return theme;
}

/**
 * Puts the theme and accent on the root element: the `dark` class switches
 * the token set, `data-accent` swaps the accent (absent means the default).
 */
export function applyAppearance(
  root: HTMLElement,
  { theme, accent }: { theme: ResolvedTheme; accent: Accent },
): void {
  root.classList.toggle('dark', theme === 'dark');
  if (accent === DEFAULT_ACCENT) {
    root.removeAttribute('data-accent');
  } else {
    root.setAttribute('data-accent', accent);
  }
}
