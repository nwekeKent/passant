import { SETTINGS_STORAGE_KEY, useSettingsStore } from './settings-store';

describe('settings store', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().reset();
  });

  it('persists theme, accent and reading size', () => {
    useSettingsStore.getState().setTheme('dark');
    useSettingsStore.getState().setAccent('green');
    useSettingsStore.getState().setReaderFontSize(18);
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)!);
    expect(saved.state).toMatchObject({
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

  it('takes engine, board and study settings, but not nonsense', () => {
    const { set } = useSettingsStore.getState();
    set({ engineDepth: 18, coordinates: false, dailyLimit: 20 });
    set({ engineDepth: 999, retention: 2, engineThreads: -1 });
    expect(useSettingsStore.getState()).toMatchObject({
      engineDepth: 18,
      coordinates: false,
      dailyLimit: 20,
      retention: 0.9,
      engineThreads: 0,
    });
  });
});
