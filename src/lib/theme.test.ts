import { applyAppearance, isAccent, isTheme, resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('keeps an explicit theme whatever the system prefers', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('follows the system preference for "system"', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });
});

describe('applyAppearance', () => {
  it('adds the dark class and accent attribute', () => {
    const root = document.createElement('html');
    applyAppearance(root, { theme: 'dark', accent: 'ink' });
    expect(root.classList.contains('dark')).toBe(true);
    expect(root.getAttribute('data-accent')).toBe('ink');
  });

  it('removes both for light with the default accent', () => {
    const root = document.createElement('html');
    root.classList.add('dark');
    root.setAttribute('data-accent', 'brick');
    applyAppearance(root, { theme: 'light', accent: 'orange' });
    expect(root.classList.contains('dark')).toBe(false);
    expect(root.hasAttribute('data-accent')).toBe(false);
  });
});

describe('guards', () => {
  it('accepts known values only', () => {
    expect(isTheme('system')).toBe(true);
    expect(isTheme('sepia')).toBe(false);
    expect(isAccent('green')).toBe(true);
    expect(isAccent(undefined)).toBe(false);
  });
});
