import JSZip from 'jszip';

import { exampleTitle } from '@/lib/books/labels';
import { toPgn } from '@/lib/chess/pgn';

import { exportData, type ExportFile } from './export';
import { ImportError, parseExportFile } from './import';
import { db as defaultDb, type PassantDB } from './schema';

/** Book files by the id their book has in the export. */
export type BookFiles = Map<number, Blob>;
export type Archive = { file: ExportFile; bookFiles: BookFiles };

const DATA = 'passant.json';
const BOOK_FILE = /^books\/(\d+)\.(epub|pdf)$/;
const MIME: Record<string, string> = {
  epub: 'application/epub+zip',
  pdf: 'application/pdf',
};

/** Every example as a game, to open in any other chess program. */
function examplesPgn({ tables }: ExportFile): string {
  const titles = new Map(tables.books.map((book) => [book.id, book.title]));
  return tables.examples
    .map((example) =>
      toPgn(example.tree, {
        Event: titles.get(example.bookId) ?? '?',
        Site: example.page ? `Page ${example.page}` : '?',
        Date: '????.??.??',
        Round: '?',
        White: exampleTitle(example),
        Black: '?',
        Result: '*',
      }),
    )
    .join('\n');
}

const gamesPgn = ({ tables }: ExportFile) =>
  tables.games
    .map((game) =>
      // As imported, unless moves were added: there may be thousands.
      game.tree ? toPgn(game.tree, game.headers) : `${game.pgn}\n`,
    )
    .join('\n');

/** Pack an export into one .zip, with its moves as PGN files too. */
export async function packArchive({
  file,
  bookFiles,
}: Archive): Promise<ArrayBuffer> {
  const zip = new JSZip();
  const text = { compression: 'DEFLATE' } as const;
  zip.file(DATA, JSON.stringify(file), text);
  if (file.tables.examples.length) {
    zip.file('examples.pgn', examplesPgn(file), text);
  }
  if (file.tables.games.length) zip.file('games.pgn', gamesPgn(file), text);
  for (const book of file.tables.books) {
    const blob = bookFiles.get(book.id);
    // Book files are compressed already.
    if (blob) {
      zip.file(`books/${book.id}.${book.format}`, await blob.arrayBuffer());
    }
  }
  return zip.generateAsync({ type: 'arraybuffer' });
}

/** Everything in the database, ready to save. */
export async function exportArchive(
  includeFiles: boolean,
  db: PassantDB = defaultDb,
): Promise<{ data: ArrayBuffer; exportedAt: number }> {
  const file = await exportData(db);
  const bookFiles: BookFiles = new Map();
  if (includeFiles) {
    for (const { id, fileBlob } of await db.books.toArray()) {
      if (fileBlob) bookFiles.set(id, fileBlob);
    }
  }
  return {
    data: await packArchive({ file, bookFiles }),
    exportedAt: file.exportedAt,
  };
}

/** Read an export: a .zip, or the plain JSON that earlier versions wrote. */
export async function readArchive(
  source: Pick<Blob, 'arrayBuffer'>,
): Promise<Archive> {
  const data = new Uint8Array(await source.arrayBuffer());
  const bookFiles: BookFiles = new Map();
  const isZip = data[0] === 0x50 && data[1] === 0x4b;
  if (!isZip) {
    return { file: parseExportFile(new TextDecoder().decode(data)), bookFiles };
  }
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new ImportError('This export is damaged and can’t be opened.');
  }
  const json = await zip.file(DATA)?.async('string');
  if (json === undefined) {
    throw new ImportError('This file is not a Passant export.');
  }
  const file = parseExportFile(json);
  for (const entry of zip.file(BOOK_FILE)) {
    const [, id, format] = BOOK_FILE.exec(entry.name)!;
    bookFiles.set(
      Number(id),
      new Blob([await entry.async('arraybuffer')], { type: MIME[format] }),
    );
  }
  return { file, bookFiles };
}
