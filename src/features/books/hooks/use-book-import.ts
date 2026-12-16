import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import type { Book } from '@/lib/db';

import { importProblem, useImportBook } from '../api';

/** Import a chosen or dropped file, then open it in the reader. */
export function useBookImport() {
  const navigate = useNavigate();
  const { mutate, isPending, error, reset } = useImportBook();
  const [duplicate, setDuplicate] = useState<{ book: Book; file: File }>();

  const open = (bookId: number) =>
    void navigate({
      to: '/books/$bookId/read',
      params: { bookId: String(bookId) },
    });

  function start(file: File, force = false) {
    setDuplicate(undefined);
    mutate(
      { file, force },
      {
        onSuccess: (result) => {
          if ('duplicate' in result) {
            setDuplicate({ book: result.duplicate, file });
          } else open(result.bookId);
        },
      },
    );
  }

  return {
    start,
    open,
    isPending,
    duplicate,
    problem: error ? importProblem(error) : undefined,
    dismiss: () => {
      setDuplicate(undefined);
      reset();
    },
  };
}
