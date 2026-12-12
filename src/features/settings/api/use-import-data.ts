import { useMutation } from '@tanstack/react-query';

import {
  db,
  importData,
  parseExportFile,
  summarizeExport,
  type ExportFile,
} from '@/lib/db';

/** Reads a chosen file and says what it holds, without writing anything. */
export function useReadExportFile() {
  return useMutation({
    mutationFn: async (file: File) => {
      const parsed = parseExportFile(await file.text());
      return { file: parsed, summary: summarizeExport(parsed) };
    },
  });
}

/** Merges a validated export into the database. */
export function useImportData() {
  return useMutation({
    mutationFn: (file: ExportFile) => importData(db, file),
  });
}
