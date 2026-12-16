import { SETTINGS_STORAGE_KEY, useSettingsStore } from './settings-store';

describe('settings store', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({ theme: 'light', accent: 'orange' });
  });

  it('persists theme, accent and reading size', () => {
    useSettingsStore.getState().setTheme('dark');
    useSettingsStore.getState().setAccent('green');
    useSettingsStore.getState().setReaderFontSize(18);
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)!);
    expect(saved.state).toEqual({
      theme: 'dark',
      accent: 'green',
      readerFontSize: 18,
    });
  });

  it('ignores unknown values when rehydrating', async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { theme: 'sepia', accent: 'ink' }, version: 1 }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().theme).toBe('light');
    expect(useSettingsStore.getState().accent).toBe('ink');
  });
});
