import { useState } from 'react';
import { PencilSimpleIcon } from '@phosphor-icons/react';

import type { BoardShape } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Tag } from '@/components/ui/tag';
import type { NoteWithSource } from '@/lib/db';

import { NoteBody } from './note-body';
import { NoteSheet } from './note-sheet';
import { SourceLink } from './source-link';

type PositionNotesProps = {
  /** Undefined while loading. */
  notes: NoteWithSource[] | undefined;
  /** Arrows on the board, added to a note when it's edited. */
  drawn?: BoardShape[];
  onSaved?: () => void;
};

/** Your notes on the position on the board, whichever book or game they're from. */
export function PositionNotes({ notes, drawn, onSaved }: PositionNotesProps) {
  const [editing, setEditing] = useState<NoteWithSource>();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader title="Notes on this position" />
      <CardBody className="flex flex-col gap-4 px-3.5 py-3">
        {notes?.length === 0 && (
          <p className="text-dim">
            No notes on this position yet. Press S to save it.
          </p>
        )}
        {notes?.map((note) => (
          <article key={note.id}>
            <div className="flex items-start gap-2">
              <h3 className="min-w-0 flex-1 font-semibold break-words">
                {note.title ?? 'Untitled note'}
              </h3>
              <Button
                size="icon"
                variant="ghost"
                className="-my-1.5 -mr-1.5"
                aria-label={`Edit ${note.title ?? 'untitled note'}`}
                onClick={() => {
                  setEditing(note);
                  setOpen(true);
                }}
              >
                <PencilSimpleIcon aria-hidden />
              </Button>
            </div>
            {note.body && <NoteBody text={note.body} className="mt-1" />}
            {note.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            )}
            {note.source && (
              <p className="mt-2 text-meta text-muted-foreground">
                From{' '}
                <SourceLink
                  source={note.source}
                  className="text-primary underline"
                >
                  {note.source.title}
                </SourceLink>
                {note.source.detail && `, ${note.source.detail}`}
              </p>
            )}
          </article>
        ))}
      </CardBody>
      {editing && (
        <NoteSheet
          key={editing.id}
          open={open}
          onClose={() => setOpen(false)}
          note={editing}
          drawn={drawn}
          onSaved={onSaved}
        />
      )}
    </Card>
  );
}
