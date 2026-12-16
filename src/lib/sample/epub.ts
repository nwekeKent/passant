import JSZip from 'jszip';

import type { BookNode } from '@/lib/epub/content';

import { SAMPLE_CHAPTER, SAMPLE_TITLE } from './chapter';

// The same every time, so the book is recognised when it's already there.
const date = new Date(Date.UTC(2026, 0, 1));

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const toHtml = (nodes: BookNode[]): string =>
  nodes
    .map((node) =>
      typeof node === 'string'
        ? escape(node)
        : `<${node.tag}>${toHtml(node.children)}</${node.tag}>`,
    )
    .join('');

/** The sample chapter as a real EPUB, read like any other book. */
export async function sampleEpub(): Promise<ArrayBuffer> {
  const zip = new JSZip();
  const files: Record<string, string> = {
    mimetype: 'application/epub+zip',
    'META-INF/container.xml':
      '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'book.opf': `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">passant-sample</dc:identifier><dc:title>${SAMPLE_TITLE}</dc:title><dc:creator>Passant</dc:creator><dc:language>en</dc:language></metadata><manifest><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/><item id="c1" href="chapter.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`,
    'nav.xhtml': `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><ol><li><a href="chapter.xhtml">${SAMPLE_TITLE}</a></li></ol></nav></body></html>`,
    'chapter.xhtml': `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${SAMPLE_TITLE}</title></head><body>${toHtml(SAMPLE_CHAPTER)}</body></html>`,
  };
  for (const [name, text] of Object.entries(files)) {
    zip.file(name, text, { date, createFolders: false });
  }
  return zip.generateAsync({ type: 'arraybuffer' });
}
