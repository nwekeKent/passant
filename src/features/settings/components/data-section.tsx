import { useRef, useState } from 'react';
import { DownloadSimpleIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ImportError, type ImportSummary } from '@/lib/db';

import { DeleteEverything } from './delete-everything';
import { CheckSetting } from './fields';
import { useExportData, useImportData, useReadExportFile } from '../api';

const LABELS: Record<keyof ImportSummary, [one: string, many: string]> = {
  books: ['book', 'books'],
  chapters: ['chapter', 'chapters'],
  examples: ['example', 'examples'],
  games: ['game', 'games'],
  notes: ['note', 'notes'],
  lines: ['opening line', 'opening lines'],
  cards: ['study card', 'study cards'],
  reviews: ['review', 'reviews'],
  puzzleAttempts: ['puzzle result', 'puzzle results'],
  settings: ['setting', 'settings'],
};

function describe(summary: ImportSummary) {
  const parts = (Object.keys(LABELS) as (keyof ImportSummary)[])
    .filter((key) => summary[key] > 0)
    .map((key) => `${summary[key]} ${LABELS[key][summary[key] === 1 ? 0 : 1]}`);
  return parts.length ? parts.join(', ') : 'nothing';
}

export function DataSection() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [includeFiles, setIncludeFiles] = useState(false);
  const exportData = useExportData();
  const readFile = useReadExportFile();
  const importData = useImportData();
  const pending = readFile.data;

  function onFile(file: File | undefined) {
    if (!file) return;
    importData.reset();
    readFile.mutate(file);
  }

  function confirmImport() {
    if (!pending) return;
    importData.mutate(pending.archive, {
      onSuccess: (added) => {
        toast(`Imported ${describe(added)}.`);
        readFile.reset();
      },
      onError: () => toast("That couldn't be imported. Nothing was changed."),
    });
  }

  const readError =
    readFile.error instanceof ImportError
      ? readFile.error.message
      : readFile.error && 'This file could not be read.';

  return (
    <Card>
      <CardHeader title="Data" />
      <CardBody className="flex flex-col gap-4">
        <p className="text-dim">
          Everything lives in this browser. Export is your backup: one file with
          your books, games, notes, study cards and review history, and the
          moves as PGN for other chess programs. Settings aren't included.
        </p>
        <CheckSetting
          label="Include the EPUB and PDF files"
          hint="Makes a bigger file. Without them, you add each book's file again after importing."
          checked={includeFiles}
          onChange={setIncludeFiles}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() =>
              exportData.mutate(includeFiles, {
                onSuccess: () => toast('Export saved.'),
                onError: () => toast("The export couldn't be made. Try again."),
              })
            }
            disabled={exportData.isPending}
          >
            <DownloadSimpleIcon aria-hidden />
            Export data
          </Button>
          <Button onClick={() => inputRef.current?.click()}>
            <UploadSimpleIcon aria-hidden />
            Import data
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,.json,application/zip,application/json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {readError && (
          <p
            role="alert"
            className="rounded-md border border-error/30 bg-error/10 px-3 py-2 text-error"
          >
            ✗ {readError}
          </p>
        )}

        {pending && (
          <div className="rounded-md border border-info/30 bg-info/10 px-3 py-3">
            <p>
              This file adds <strong>{describe(pending.summary)}</strong>.
              Nothing you already have is replaced.
            </p>
            <div className="mt-3 flex gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={confirmImport}
                disabled={importData.isPending}
              >
                Import
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => readFile.reset()}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <DeleteEverything />
      </CardBody>
    </Card>
  );
}
