import { useMutation } from '@tanstack/react-query';

import { exportArchive } from '@/lib/db/archive';
import { exportFileName } from '@/lib/db';

function download(data: ArrayBuffer, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([data], { type: 'application/zip' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  // Some browsers start reading the file only after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Exports everything to one file the browser saves locally. */
export function useExportData() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async (includeFiles: boolean) => {
      const { data, exportedAt } = await exportArchive(includeFiles);
      download(data, exportFileName(exportedAt));
    },
  });
}
