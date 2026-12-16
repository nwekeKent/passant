import {
  getDocument,
  GlobalWorkerOptions,
  PasswordException,
  TextLayer,
  type PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

import {
  BookFileError,
  type BookFileInfo,
  type FileChapter,
} from '@/lib/books/types';

GlobalWorkerOptions.workerSrc = workerUrl;

export type DrawnPage = {
  /** Resolves with whether the page has any text to select. */
  done: Promise<{ hasText: boolean }>;
  cancel: () => void;
};

export type OpenPdf = {
  info: BookFileInfo;
  /** Height divided by width. */
  pageRatio: (page: number) => Promise<number>;
  /** Draw a page `width` CSS pixels wide, with selectable text on top. */
  draw: (
    page: number,
    width: number,
    canvas: HTMLCanvasElement,
    textLayer: HTMLElement,
  ) => DrawnPage;
  close: () => void;
};

/** Past this a canvas fails on some devices, so big pages are drawn coarser. */
const MAX_PIXELS = 16_000_000;

export async function openPdf(file: Blob): Promise<OpenPdf> {
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: '/pdf/cmaps/',
    standardFontDataUrl: '/pdf/standard_fonts/',
    wasmUrl: '/pdf/wasm/',
    enableXfa: false,
  });
  let pdf: PDFDocumentProxy;
  try {
    pdf = await task.promise;
  } catch (error) {
    void task.destroy();
    throw new BookFileError(
      error instanceof PasswordException
        ? 'This PDF is locked with a password. Remove the password first, then import it again.'
        : 'This PDF is damaged and can’t be opened.',
    );
  }

  const metadata = await pdf.getMetadata().catch(() => undefined);
  const details = metadata?.info as
    | { Title?: string; Author?: string }
    | undefined;

  return {
    info: {
      format: 'pdf',
      title: details?.Title?.trim() || undefined,
      author: details?.Author?.trim() || undefined,
      pageCount: pdf.numPages,
      chapters: await readOutline(pdf),
    },
    async pageRatio(number) {
      const { width, height } = (await pdf.getPage(number)).getViewport({
        scale: 1,
      });
      return height / width;
    },
    draw(number, width, canvas, textLayer) {
      let cancelled = false;
      let stop: (() => void) | undefined;
      const run = async () => {
        const page = await pdf.getPage(number);
        if (cancelled) return { hasText: false };
        const scale = width / page.getViewport({ scale: 1 }).width;
        const viewport = page.getViewport({ scale });
        const density = Math.min(
          globalThis.devicePixelRatio || 1,
          Math.sqrt(MAX_PIXELS / (viewport.width * viewport.height)),
        );
        canvas.width = Math.floor(viewport.width * density);
        canvas.height = Math.floor(viewport.height * density);
        const drawing = page.render({
          canvas,
          viewport,
          transform: [density, 0, 0, density, 0, 0],
        });
        stop = () => drawing.cancel();
        const content = await page.getTextContent();
        if (cancelled) return { hasText: false };
        textLayer.replaceChildren();
        textLayer.style.setProperty('--total-scale-factor', String(scale));
        const layer = new TextLayer({
          textContentSource: content,
          container: textLayer,
          viewport,
        });
        stop = () => {
          drawing.cancel();
          layer.cancel();
        };
        await Promise.all([drawing.promise, layer.render()]);
        return {
          hasText: content.items.some((i) => 'str' in i && i.str.trim()),
        };
      };
      return {
        done: run(),
        cancel() {
          cancelled = true;
          stop?.();
        },
      };
    },
    close: () => void task.destroy(),
  };
}

/** Top-level bookmarks with the page they point at. */
async function readOutline(pdf: PDFDocumentProxy): Promise<FileChapter[]> {
  const outline = (await pdf.getOutline().catch(() => null)) ?? [];
  const chapters: FileChapter[] = [];
  for (const { title, dest } of outline) {
    try {
      const target =
        typeof dest === 'string' ? await pdf.getDestination(dest) : dest;
      const ref: unknown = target?.[0];
      const index =
        typeof ref === 'number'
          ? ref
          : ref && (await pdf.getPageIndex(ref as never));
      if (typeof index !== 'number' || !title.trim()) continue;
      chapters.push({ title: title.trim(), page: index + 1 });
    } catch {
      // A bookmark to nowhere.
    }
  }
  chapters.sort((a, b) => a.page - b.page);
  return chapters;
}
