import { PencilSimpleIcon } from '@phosphor-icons/react';

import { MiniBoard } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tag } from '@/components/ui/tag';
import type { NoteWithSource } from '@/lib/db';
import { plainText } from '@/lib/markdown';

import { SourceLink } from './source-link';

/** A note in the grid. It opens where it was taken, if that still exists. */
export function NoteCard({
  note,
  onEdit,
}: {
  note: NoteWithSource;
  onEdit: () => void;
}) {
  const { source } = note;
  const title = note.title ?? 'Untitled note';
  const excerpt = plainText(note.body);
  const face = (
    <>
      <MiniBoard
        fen={note.fen}
        shapes={note.shapes}
        label="Position"
        className="pointer-events-none w-full"
      />
      <h2 className="mt-3 font-semibold break-words group-hover:underline">
        {title}
      </h2>
    </>
  );
  return (
    <Card as="article" className="flex h-full flex-col p-3.5">
      {source ? (
        <SourceLink source={source} className="group block rounded-sm">
          {face}
        </SourceLink>
      ) : (
        <button
          type="button"
          onClick={onEdit}
          className="group block rounded-sm text-left"
        >
          {face}
        </button>
      )}
      {excerpt && (
        <p className="mt-1 line-clamp-3 break-words text-dim">{excerpt}</p>
      )}
      {note.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {note.tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>
      )}
      <div className="mt-auto flex items-end gap-2 pt-2">
        <p className="min-w-0 flex-1 text-meta break-words text-muted-foreground">
          {source
            ? [source.title, source.detail].filter(Boolean).join(', ')
            : note.bookId || note.gameId
              ? 'Its book or game was deleted'
              : null}
        </p>
        <Button
          size="icon"
          variant="ghost"
          className="-mr-1.5 -mb-1.5"
          aria-label={`Edit ${title}`}
          onClick={onEdit}
        >
          <PencilSimpleIcon aria-hidden />
        </Button>
      </div>
    </Card>
  );
}
