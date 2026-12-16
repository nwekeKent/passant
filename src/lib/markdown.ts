/**
 * The part of Markdown a chess note needs: headings, lists, quotes, bold,
 * italic and code. Read into plain data, so a note can never inject markup.
 * Anything else stays as typed.
 */

export type Inline =
  | string
  | { type: 'strong' | 'em'; children: Inline[] }
  | { type: 'code'; text: string };

export type Block =
  | { type: 'paragraph' | 'heading' | 'quote'; children: Inline[] }
  | { type: 'list'; ordered: boolean; start: number; items: Inline[][] };

// Underscores only count at the edge of a word, so snake_case survives.
const INLINE =
  /`([^`]+)`|\*\*(\S(?:.*?\S)?)\*\*|\*(\S(?:[^*]*?\S)?)\*|(?<!\w)_(\S(?:[^_]*?\S)?)_(?!\w)/s;

export function parseInline(text: string): Inline[] {
  const match = INLINE.exec(text);
  if (!match) return text ? [text] : [];
  const [whole, code, strong, star, underscore] = match;
  const em = star ?? underscore;
  const before = text.slice(0, match.index);
  return [
    ...(before ? [before] : []),
    code !== undefined
      ? { type: 'code', text: code }
      : strong !== undefined
        ? { type: 'strong', children: parseInline(strong) }
        : { type: 'em', children: parseInline(em) },
    ...parseInline(text.slice(match.index + whole.length)),
  ];
}

export function parseMarkdown(text: string): Block[] {
  const blocks: Block[] = [];
  let open: { type: 'paragraph' | 'quote'; lines: string[] } | undefined;
  const close = () => {
    if (open) {
      blocks.push({
        type: open.type,
        children: parseInline(open.lines.join('\n')),
      });
    }
    open = undefined;
  };

  for (const line of text.split(/\r?\n/)) {
    const heading = /^#{1,6}\s+(.+)/.exec(line);
    const bullet = /^\s*[-*+]\s+(.+)/.exec(line);
    // "1. Keep the pawn" is a list; "1. e4 e5" is a move.
    const numbered = /^\s*(\d{1,3})[.)]\s+(.+)/.exec(line);
    const quote = /^>\s?(.*)/.exec(line);
    const item =
      bullet?.[1] ?? (numbered && !isMove(numbered[2]) && numbered[2]);
    if (!line.trim()) close();
    else if (heading) {
      close();
      blocks.push({ type: 'heading', children: parseInline(heading[1]) });
    } else if (item) {
      close();
      const last = blocks.at(-1);
      const ordered = !bullet;
      if (last?.type === 'list' && last.ordered === ordered) {
        last.items.push(parseInline(item));
      } else {
        blocks.push({
          type: 'list',
          ordered,
          start: ordered ? Number(numbered![1]) : 1,
          items: [parseInline(item)],
        });
      }
    } else {
      const type = quote ? 'quote' : 'paragraph';
      if (open?.type !== type) close();
      open ??= { type, lines: [] };
      open.lines.push(quote ? quote[1] : line);
    }
  }
  close();
  return blocks;
}

function isMove(text: string): boolean {
  return /^(?:[KQRBN][a-h1-8x]{1,4}|[a-h]x?[a-h]?[1-8]|[O0]-[O0])/.test(text);
}

/** A note's text on one line, without its markup. */
export function plainText(markdown: string): string {
  const flat = (nodes: Inline[]): string =>
    nodes
      .map((node) =>
        typeof node === 'string'
          ? node
          : node.type === 'code'
            ? node.text
            : flat(node.children),
      )
      .join('');
  return parseMarkdown(markdown)
    .map((block) =>
      block.type === 'list'
        ? block.items.map(flat).join(' · ')
        : flat(block.children),
    )
    .join(' ')
    .replace(/\s+/g, ' ');
}
