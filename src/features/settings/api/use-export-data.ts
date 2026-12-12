import { useMutation } from '@tanstack/react-query';

import { db, exportData, exportFileName } from '@/lib/db';

function download(json: string, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([json], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Exports everything to a JSON file the browser saves locally. */
export function useExportData() {
  return useMutation({
    mutationFn: async () => {
      const file = await exportData(db);
      download(JSON.stringify(file), exportFileName(file.exportedAt));
      return file;
    },
  });
}
