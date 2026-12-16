import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import { BookFileError, hashFile, readBookFile } from '@/lib/books';
import {
  addFileBook,
  attachFile,
  db,
  deleteBook,
  deleteExample,
  findBookByHash,
  renameBook,
  type Book,
} from '@/lib/db';
import type { OpenEpub } from '@/lib/epub/open';
import type { OpenPdf } from '@/lib/pdf/open';

// All of this stays on the device, so none of it waits for a connection.
const networkMode = 'always';

export type ImportResult = { bookId: number } | { duplicate: Book };

/** Import an EPUB or PDF. A file that's already on the shelf needs `force`. */
export function useImportBook() {
  return useMutation({
    networkMode,
    mutationFn: async ({
      file,
      force = false,
    }: {
      file: File;
      force?: boolean;
    }): Promise<ImportResult> => {
      const read = await readBookFile(file);
      const duplicate = force ? undefined : await findBookByHash(read.hash);
      if (duplicate) return { duplicate };
      // Ask the browser not to clear books away when space runs low.
      void navigator.storage?.persist?.();
      return { bookId: await addFileBook(read) };
    },
  });
}

/** The sample book (X1), added to the shelf unless it's there already. */
export function useAddSample() {
  return useMutation({
    networkMode,
    mutationFn: async (): Promise<number> => {
      const { sampleEpub, SAMPLE_TITLE } = await import('@/lib/sample');
      const read = await readBookFile(
        new File([await sampleEpub()], `${SAMPLE_TITLE}.epub`),
      );
      const there = await findBookByHash(read.hash);
      return there ? there.id : addFileBook(read);
    },
  });
}

/** What to tell the reader when an import goes wrong. */
export function importProblem(error: unknown): string {
  if (error instanceof BookFileError) return error.message;
  if (error instanceof Error && /quota/i.test(error.name + error.message)) {
    return "There isn't enough space on this device for that book.";
  }
  return "That book couldn't be opened.";
}

export function useAttachFile(bookId: number) {
  return useMutation({
    networkMode,
    mutationFn: async (file: File) => {
      if (!(await attachFile(bookId, file, await hashFile(file)))) {
        throw new BookFileError('That’s a different file from this book’s.');
      }
    },
  });
}

export function useRenameBook(bookId: number) {
  return useMutation({
    networkMode,
    mutationFn: (title: string) => renameBook(bookId, title),
  });
}

export function useDeleteBook() {
  return useMutation({
    networkMode,
    mutationFn: (id: number) => deleteBook(id),
  });
}

export function useDeleteExample() {
  return useMutation({
    networkMode,
    mutationFn: (id: number) => deleteExample(id),
  });
}

export type OpenedBook =
  | { format: 'epub'; epub: OpenEpub }
  | { format: 'pdf'; pdf: OpenPdf };

/** The book's file, open for reading for as long as the screen is. */
export function useOpenBook(
  bookId: number,
  hasFile: boolean,
): { opened?: OpenedBook; error?: string } {
  const [state, setState] = useState<{
    opened?: OpenedBook;
    error?: string;
  }>({});

  useEffect(() => {
    if (!hasFile) return;
    let closed = false;
    let close: (() => void) | undefined;
    const open = async () => {
      const book = await db.books.get(bookId);
      if (!book?.fileBlob) return;
      let opened: OpenedBook;
      if (book.format === 'pdf') {
        const { openPdf } = await import('@/lib/pdf/open');
        const pdf = await openPdf(book.fileBlob);
        close = pdf.close;
        opened = { format: 'pdf', pdf };
      } else {
        const { openEpub } = await import('@/lib/epub/open');
        opened = { format: 'epub', epub: await openEpub(book.fileBlob) };
      }
      if (closed) close?.();
      else setState({ opened });
    };
    open().catch((error: unknown) => {
      if (!closed) setState({ error: importProblem(error) });
    });
    return () => {
      closed = true;
      close?.();
    };
  }, [bookId, hasFile]);

  return state;
}
