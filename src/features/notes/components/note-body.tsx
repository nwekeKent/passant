import { Fragment } from 'react';

import { parseMarkdown, type Inline } from '@/lib/markdown';
import { cn } from '@/lib/utils';

/** A note's text, with its Markdown. */
export function NoteBody({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-2 break-words', className)}>
      {parseMarkdown(text).map((block, i) => {
        switch (block.type) {
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List
                key={i}
                {...(block.ordered && { start: block.start })}
                className={cn(
                  'pl-5',
                  block.ordered ? 'list-decimal' : 'list-disc',
                )}
              >
                {block.items.map((item, j) => (
                  <li key={j}>{draw(item)}</li>
                ))}
              </List>
            );
          }
          case 'heading':
            // Its level depends on where the note is shown, so it's only text.
            return (
              <p key={i} className="font-semibold">
                {draw(block.children)}
              </p>
            );
          case 'quote':
            return (
              <blockquote
                key={i}
                className="border-l-2 border-line-strong pl-3 whitespace-pre-line text-dim"
              >
                {draw(block.children)}
              </blockquote>
            );
          case 'paragraph':
            return (
              <p key={i} className="whitespace-pre-line">
                {draw(block.children)}
              </p>
            );
        }
      })}
    </div>
  );
}

function draw(nodes: Inline[]) {
  return nodes.map((node, i) => {
    if (typeof node === 'string') return <Fragment key={i}>{node}</Fragment>;
    if (node.type === 'code') {
      return (
        <code key={i} className="font-mono text-notation">
          {node.text}
        </code>
      );
    }
    const Mark = node.type;
    return <Mark key={i}>{draw(node.children)}</Mark>;
  });
}
