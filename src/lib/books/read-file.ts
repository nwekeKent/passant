import { BookFileError, type BookFileInfo } from './types';

export type BookFile = {
  info: BookFileInfo;
  title: string;
  /** SHA-256, to recognise the same file. */
  hash: string;
  blob: Blob;
};

/** What the file really is, whatever its name says. */
export async function detectFormat(
  file: Blob,
): Promise<'epub' | 'pdf' | undefined> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const text = String.fromCharCode(...head);
  if (text.includes('%PDF-')) return 'pdf';
  if (text.startsWith('PK')) return 'epub';
  return undefined;
}

export async function hashFile(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    await file.arrayBuffer(),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** PDFs often carry the name of the document they were made from instead. */
const USELESS_TITLE =
  /^(untitled|microsoft word|.*\.(docx?|indd|qxd|tex|dvi|pdf)$)/i;

/** "my_system-nimzowitsch.pdf" → "my system nimzowitsch" */
export function titleFromName(name: string): string {
  return (
    name
      .replace(/\.(epub|pdf)$/i, '')
      .replace(/[_]+|(?<=\w)-(?=\w)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Untitled book'
  );
}

/** Check a chosen file and read its title and contents. */
export async function readBookFile(file: File): Promise<BookFile> {
  const format = await detectFormat(file);
  if (!format) {
    throw new BookFileError(
      'Passant opens EPUB and PDF files. This is neither.',
    );
  }
  let info: BookFileInfo;
  // Both readers are large, so they load only when there's a file for them.
  if (format === 'pdf') {
    const { openPdf } = await import('@/lib/pdf/open');
    const pdf = await openPdf(file);
    info = pdf.info;
    pdf.close();
  } else {
    const { openEpub } = await import('@/lib/epub/open');
    info = (await openEpub(file)).info;
  }
  const { title } = info;
  return {
    info,
    title:
      title && !USELESS_TITLE.test(title) ? title : titleFromName(file.name),
    hash: await hashFile(file),
    blob: new Blob([file], {
      type: format === 'pdf' ? 'application/pdf' : 'application/epub+zip',
    }),
  };
}
