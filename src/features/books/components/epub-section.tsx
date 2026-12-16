import { createElement, useEffect, useState, type ReactNode } from 'react';

import type { BookNode } from '@/lib/epub/content';
import type { OpenEpub } from '@/lib/epub/open';
import { cn } from '@/lib/utils';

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

/** One section of an EPUB in Passant's own book style. */
export function EpubSection({
  epub,
  page,
  fontSize,
}: {
  epub: OpenEpub;
  page: number;
  fontSize: number;
}) {
  const [section, setSection] = useState<{
    page: number;
    nodes?: BookNode[];
  }>();

  useEffect(() => {
    let outdated = false;
    epub.section(page).then(
      (nodes) => {
        if (!outdated) setSection({ page, nodes });
      },
      () => {
        if (!outdated) setSection({ page });
      },
    );
    return () => {
      outdated = true;
    };
  }, [epub, page]);

  if (section?.page !== page) return null;
  return (
    <article
      className="mx-auto max-w-[42rem] rounded-lg border border-line bg-paper px-5 py-6 font-serif leading-[1.75] break-words sm:px-9"
      style={{ fontSize }}
    >
      {section.nodes ? (
        section.nodes.length > 0 ? (
          draw(section.nodes, epub)
        ) : (
          <p className="text-dim">This section is empty.</p>
        )
      ) : (
        <p className="text-error">This section couldn't be read.</p>
      )}
    </article>
  );
}

function draw(nodes: BookNode[], epub: OpenEpub): ReactNode {
  return nodes.map((node, i) => {
    if (typeof node === 'string') return node;
    const { tag, children } = node;
    if (tag === 'img') {
      return <BookImage key={i} epub={epub} src={node.src!} alt={node.alt} />;
    }
    const props = { key: i, className: cn(CLASSES[tag]) || undefined };
    // Spaces between table rows aren't allowed in a table.
    const inner = /^(table|tbody|tr)$/.test(tag)
      ? children.filter((c) => typeof c !== 'string')
      : children;
    return VOID.has(tag)
      ? createElement(tag, props)
      : createElement(LOWERED[tag] ?? tag, props, draw(inner, epub));
  });
}

function BookImage({
  epub,
  src,
  alt,
}: {
  epub: OpenEpub;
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
