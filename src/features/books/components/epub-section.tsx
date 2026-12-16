import {
  createElement,
  Fragment,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import type { OpenEpub } from '@/lib/epub/open';
import type { PlacedNode } from '@/lib/epub/text';
import { cn } from '@/lib/utils';

import type { FoundExample } from '../hooks/use-section';
import { hiddenRange, type ReadingPlace } from '../lib/reading-place';
import { BookText, type TextActions } from './book-text';

const CLASSES: Record<string, string> = {
  p: 'my-3',
  // The page has its own h1, so a book's headings start one level down.
  h1: 'mt-6 mb-3 text-book-title font-semibold',
  h2: 'mt-6 mb-3 text-[1.2em] font-semibold',
  h3: 'mt-5 mb-2 text-[1.1em] font-semibold',
  h4: 'mt-4 mb-2 font-semibold',
  h5: 'mt-4 mb-2 font-semibold',
  h6: 'mt-4 mb-2 font-semibold',
  ul: 'my-3 list-disc pl-6',
  ol: 'my-3 list-decimal pl-6',
  blockquote: 'my-4 border-l-2 border-line-strong pl-4 text-dim',
  pre: 'my-3 font-mono text-notation whitespace-pre-wrap',
  hr: 'my-6 border-line',
  table: 'my-4 border-collapse',
  td: 'border border-line px-2 py-1 align-top',
  th: 'border border-line px-2 py-1 text-left align-top',
  figure: 'my-4',
  figcaption: 'mt-1 text-meta text-muted-foreground',
};
const LOWERED: Record<string, string> = { h1: 'h2', h2: 'h3', h3: 'h4' };
const VOID = new Set(['br', 'hr']);

type EpubSectionProps = TextActions & {
  epub: Pick<OpenEpub, 'image'>;
  /** Undefined if the section couldn't be read. */
  nodes?: PlacedNode[];
  found: FoundExample[];
  place?: ReadingPlace;
  fontSize: number;
};

/** One section of an EPUB in Passant's own book style, moves and all. */
export function EpubSection({
  epub,
  nodes,
  found,
  place,
  fontSize,
  ...actions
}: EpubSectionProps) {
  const hidden = hiddenRange(place);

  const draw = (children: PlacedNode[]): ReactNode =>
    children.map((node, i) => {
      if ('text' in node) {
        return (
          <BookText
            key={i}
            text={node.text}
            start={node.start}
            found={found}
            // Text of other examples needn't be drawn again on every move.
            place={
              place &&
              node.start < place.example.end &&
              node.start + node.text.length > place.example.start
                ? place
                : undefined
            }
            {...actions}
          />
        );
      }
      if (hidden && node.start > hidden.from && node.start < hidden.to) {
        return null;
      }
      const { tag } = node;
      if (tag === 'img') {
        return <BookImage key={i} epub={epub} src={node.src!} alt={node.alt} />;
      }
      const props = { key: i, className: cn(CLASSES[tag]) || undefined };
      // Spaces between table rows aren't allowed in a table.
      const inner = /^(table|tbody|tr)$/.test(tag)
        ? node.children.filter((c) => 'tag' in c)
        : node.children;
      if (VOID.has(tag)) return createElement(tag, props);
      const element = createElement(LOWERED[tag] ?? tag, props, draw(inner));
      if (!node.openingTable) return element;
      return (
        <Fragment key={i}>
          {element}
          <p className="my-3 text-meta text-muted-foreground">
            To play through this table, select it and press “Read selected
            moves”. You can then choose a column.
          </p>
        </Fragment>
      );
    });

  return (
    <article
      className="mx-auto max-w-[42rem] rounded-lg border border-line bg-paper px-5 py-6 font-serif leading-[1.75] break-words sm:px-9"
      style={{ fontSize }}
    >
      {nodes ? (
        nodes.length > 0 ? (
          <>
            {draw(nodes)}
            {hidden && (
              <p className="mt-4 text-meta text-muted-foreground">
                The rest of this game shows as you go.
              </p>
            )}
          </>
        ) : (
          <p className="text-dim">This section is empty.</p>
        )
      ) : (
        <p className="text-error">This section couldn't be read.</p>
      )}
    </article>
  );
}

function BookImage({
  epub,
  src,
  alt,
}: {
  epub: Pick<OpenEpub, 'image'>;
  src: string;
  alt?: string;
}) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let current: string | undefined;
    let outdated = false;
    void epub.image(src).then((blob) => {
      if (!blob || outdated) return;
      current = URL.createObjectURL(blob);
      setUrl(current);
    });
    return () => {
      outdated = true;
      if (current) URL.revokeObjectURL(current);
    };
  }, [epub, src]);
  if (!url) return alt || null;
  return (
    <img
      src={url}
      alt={alt || 'Picture from the book'}
      className="inline-block h-auto max-w-full"
    />
  );
}
