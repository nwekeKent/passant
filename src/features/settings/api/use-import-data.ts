import { useMutation } from '@tanstack/react-query';

import { db, importData, summarizeExport } from '@/lib/db';
import { readArchive, type Archive } from '@/lib/db/archive';

/** Reads a chosen file and says what it holds, without writing anything. */
export function useReadExportFile() {
  return useMutation({
    networkMode: 'always',
    mutationFn: async (file: File) => {
      const archive = await readArchive(file);
      return { archive, summary: summarizeExport(archive.file) };
    },
  });
}

/** Merges a validated export into the database. */
export function useImportData() {
  return useMutation({
    networkMode: 'always',
    mutationFn: ({ file, bookFiles }: Archive) =>
      importData(db, file, bookFiles),
  });
}
