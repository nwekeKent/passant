import { useMutation } from '@tanstack/react-query';

import { clearData } from '@/lib/db';
import { useSettingsStore } from '@/store/settings-store';

/** Empties the database and puts the settings back as they were at first. */
export function useDeleteEverything() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      await clearData();
      useSettingsStore.getState().reset();
    },
  });
}
