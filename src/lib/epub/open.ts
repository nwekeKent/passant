import JSZip from 'jszip';

import { BookFileError, type BookFileInfo } from '@/lib/books/types';

import { resolvePath, textOf, toBookNodes, type BookNode } from './content';

export type OpenEpub = {
  info: BookFileInfo;
  /** A section's content, numbered from 1 in reading order. */
  section: (page: number) => Promise<BookNode[]>;
  image: (path: string) => Promise<Blob | undefined>;
};

type Item = { href: string; type: string; properties: string };

const IMAGE_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

/** Scrambled fonts are normal in EPUBs; anything else encrypted is DRM. */
const FONT_OBFUSCATION =
  /idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC/;

const elements = (root: Document | Element, name: string) => [
  ...root.getElementsByTagNameNS('*', name),
];

function parseXml(text: string): Document {
  return new DOMParser().parseFromString(text, 'application/xml');
}

/** XHTML if it is, otherwise as forgiving as a browser is with HTML. */
function parsePage(text: string): Document {
  const strict = new DOMParser().parseFromString(text, 'application/xhtml+xml');
  if (elements(strict, 'parsererror').length === 0 && strict.body) {
    return strict;
  }
  return new DOMParser().parseFromString(
    text.replace(/<\?xml[^>]*\?>/, ''),
    'text/html',
  );
}

const squash = (text: string | null | undefined) =>
  text?.replace(/\s+/g, ' ').trim() || undefined;

export async function openEpub(file: Blob): Promise<OpenEpub> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw new BookFileError('This EPUB is damaged and can’t be opened.');
  }
  const read = async (path: string) => zip.file(path)?.async('string');

  const encryption = await read('META-INF/encryption.xml');
  if (encryption) {
    const locked = elements(parseXml(encryption), 'EncryptedData').some(
      (data) =>
        !FONT_OBFUSCATION.test(
          elements(data, 'EncryptionMethod')[0]?.getAttribute('Algorithm') ??
            '',
        ),
    );
    if (locked) {
      throw new BookFileError(
        'This EPUB is copy-protected (DRM), so Passant can’t read it.',
      );
    }
  }

  const container = await read('META-INF/container.xml');
  const opfPath =
    container &&
    elements(parseXml(container), 'rootfile')[0]?.getAttribute('full-path');
  const opfText = opfPath && (await read(opfPath));
  if (!opfText) {
    throw new BookFileError('This file isn’t a complete EPUB.');
  }
  const opf = parseXml(opfText);

  const items = new Map<string, Item>();
  for (const item of elements(opf, 'item')) {
    items.set(item.getAttribute('id') ?? '', {
      href: resolvePath(opfPath, item.getAttribute('href') ?? ''),
      type: item.getAttribute('media-type') ?? '',
      properties: item.getAttribute('properties') ?? '',
    });
  }
  const spine = elements(opf, 'itemref')
    .filter((ref) => ref.getAttribute('linear') !== 'no')
    .map((ref) => items.get(ref.getAttribute('idref') ?? '')?.href)
    .filter((href): href is string => !!href && zip.file(href) !== null);
  if (spine.length === 0) {
    throw new BookFileError('There’s nothing to read in this EPUB.');
  }

  const titles = await readContents(items, opf, read);
  const isbn = elements(opf, 'identifier')
    .map((id) => id.textContent?.replace(/[^\dX]/gi, '') ?? '')
    .find((id) => /^(97[89]\d{10}|\d{9}[\dX])$/i.test(id));

  return {
    info: {
      format: 'epub',
      title: squash(elements(opf, 'title')[0]?.textContent),
      author: squash(elements(opf, 'creator')[0]?.textContent),
      ...(isbn && { isbn }),
      pageCount: spine.length,
      chapters: spine.map((href, i) => ({
        title: titles.get(href) ?? `Section ${i + 1}`,
        page: i + 1,
        epubHref: href,
      })),
    },
    async section(page) {
      const path = spine[page - 1];
      const text = path && (await read(path));
      return text ? toBookNodes(parsePage(text).body, path) : [];
    },
    async image(path) {
      const data = await zip.file(path)?.async('arraybuffer');
      const extension = path.split('.').at(-1)?.toLowerCase() ?? '';
      const type = IMAGE_TYPES[extension];
      return data && type ? new Blob([data], { type }) : undefined;
    },
  };
}

/** Titles by file, from the EPUB 3 contents page or the older NCX. */
async function readContents(
  items: Map<string, Item>,
  opf: Document,
  read: (path: string) => Promise<string | undefined>,
): Promise<Map<string, string>> {
  const titles = new Map<string, string>();
  const add = (from: string, href: string | null, title?: string) => {
    if (!href || !title) return;
    const path = resolvePath(from, href);
    // The first entry for a file is the chapter; later ones are parts of it.
    if (!titles.has(path)) titles.set(path, title);
  };

  const all = [...items.values()];
  const nav = all.find((item) => item.properties.split(/\s+/).includes('nav'));
  const navText = nav && (await read(nav.href));
  if (navText) {
    const page = parsePage(navText);
    const navs = elements(page, 'nav');
    const toc =
      navs.find((n) => /toc/.test(n.getAttribute('epub:type') ?? '')) ??
      navs[0];
    for (const link of toc ? elements(toc, 'a') : []) {
      add(
        nav.href,
        link.getAttribute('href'),
        squash(textOf(toBookNodes(link, nav.href))),
      );
    }
  }
  if (titles.size > 0) return titles;

  const ncxId = elements(opf, 'spine')[0]?.getAttribute('toc') ?? '';
  const ncx =
    items.get(ncxId) ?? all.find((i) => i.type === 'application/x-dtbncx+xml');
  const ncxText = ncx && (await read(ncx.href));
  for (const point of ncxText ? elements(parseXml(ncxText), 'navPoint') : []) {
    add(
      ncx!.href,
      elements(point, 'content')[0]?.getAttribute('src') ?? null,
      squash(elements(point, 'text')[0]?.textContent),
    );
  }
  return titles;
}
