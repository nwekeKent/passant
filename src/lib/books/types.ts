/** A file can't be imported, with a reason to show. */
export class BookFileError extends Error {
  override name = 'BookFileError';
}

export type FileChapter = {
  title: string;
  /** PDF page, or number of the section in an EPUB, from 1. */
  page: number;
  epubHref?: string;
};

/** What an import needs to know about a file. */
export type BookFileInfo = {
  format: 'epub' | 'pdf';
  title?: string;
  author?: string;
  isbn?: string;
  pageCount: number;
  chapters: FileChapter[];
};
