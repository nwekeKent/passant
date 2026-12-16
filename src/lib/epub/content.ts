/**
 * A section of an EPUB as plain data. EPUBs are untrusted web pages, so
 * nothing of their markup is used directly: only known tags survive, without
 * styles, scripts, links or attributes.
 */
export type BookNode = string | BookElement;

export type BookElement = {
  tag: BookTag;
  children: BookNode[];
  /** Images: path inside the EPUB, and the description. */
  src?: string;
  alt?: string;
};

const TAGS = [
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'strong',
  'em',
  'sub',
  'sup',
  'br',
  'hr',
  'table',
  'tbody',
  'tr',
  'td',
  'th',
  'figure',
  'figcaption',
  'img',
  'div',
] as const;

export type BookTag = (typeof TAGS)[number];

const RENAMED: Record<string, BookTag> = {
  b: 'strong',
  i: 'em',
  cite: 'em',
  section: 'div',
  article: 'div',
  header: 'div',
  footer: 'div',
  aside: 'div',
  main: 'div',
  thead: 'tbody',
  tfoot: 'tbody',
  dl: 'div',
  dt: 'p',
  dd: 'p',
};

const DROPPED = new Set([
  'script',
  'style',
  'link',
  'meta',
  'title',
  'head',
  'template',
  'iframe',
  'object',
  'embed',
  'audio',
  'video',
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'math',
]);

/** A piece drawn as a small picture: its description is the letter. */
const PIECE = /^\s*([KQRBN♔-♟])\s*$/;
const PIECE_NAMES: Record<string, string> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
};

function pieceLetter(alt: string): string | undefined {
  return PIECE.exec(alt)?.[1] ?? PIECE_NAMES[alt.trim().toLowerCase()];
}

/** Path of `href` as seen from the file `from`, both inside the EPUB. */
export function resolvePath(from: string, href: string): string {
  const [file] = href.split('#');
  let decoded = file;
  try {
    decoded = decodeURIComponent(file);
  } catch {
    // Not percent-encoded after all.
  }
  if (!decoded) return from;
  const parts = decoded.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const part of decoded.split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
}

/** Convert a section's body. `path` is the section's own file. */
export function toBookNodes(body: Element, path: string): BookNode[] {
  const nodes: BookNode[] = [];
  const add = (node: BookNode) => {
    const last = nodes.at(-1);
    if (typeof node === 'string' && typeof last === 'string') {
      nodes[nodes.length - 1] = last + node;
    } else nodes.push(node);
  };

  for (const child of body.childNodes) {
    if (child.nodeType === 3) {
      add(child.textContent ?? '');
      continue;
    }
    if (child.nodeType !== 1) continue;
    const element = child as Element;
    const name = element.localName.toLowerCase();
    if (DROPPED.has(name)) continue;
    if (name === 'img' || name === 'image') {
      const alt = element.getAttribute('alt') ?? '';
      const letter = pieceLetter(alt);
      const href =
        element.getAttribute('src') ??
        element.getAttribute('href') ??
        element.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ??
        element.getAttribute('xlink:href');
      if (letter) add(letter);
      // Pictures from the web are left out: books never go online.
      else if (href && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) {
        add({ tag: 'img', children: [], src: resolvePath(path, href), alt });
      } else if (alt) add(alt);
      continue;
    }
    const children = toBookNodes(element, path);
    const tag =
      RENAMED[name] ??
      (TAGS.includes(name as BookTag) ? (name as BookTag) : undefined);
    // Anything else, such as <span> and <a>, leaves just what's inside.
    if (tag) add({ tag, children });
    else children.forEach(add);
  }
  return nodes;
}

export function textOf(nodes: BookNode[]): string {
  return nodes
    .map((n) => (typeof n === 'string' ? n : textOf(n.children)))
    .join('');
}
