import { useRef } from 'react';

import { Button } from '@/components/ui/button';

import { importProblem, useAttachFile } from '../api';

/** Exports leave book files out, so an imported book may need its file. */
export function MissingFile({ bookId }: { bookId: number }) {
  const input = useRef<HTMLInputElement>(null);
  const attach = useAttachFile(bookId);
  return (
    <div className="max-w-lg">
      <p className="mb-4 text-dim">
        This book's file isn't on this device. Choose it again to read it here.
        Your examples are safe.
      </p>
      <input
        ref={input}
        type="file"
        accept=".epub,.pdf"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) attach.mutate(file);
        }}
      />
      <Button
        variant="primary"
        disabled={attach.isPending}
        onClick={() => input.current?.click()}
      >
        Choose the file
      </Button>
      {attach.isError && (
        <p role="alert" className="mt-3 text-error">
          ✗ {importProblem(attach.error)}
        </p>
      )}
    </div>
  );
}
