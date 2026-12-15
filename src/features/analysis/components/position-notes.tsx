import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Tag } from '@/components/ui/tag';

import { usePositionNotes } from '../api';

/** Your notes on the position on the board, whichever book or game they're from. */
export function PositionNotes({ fen }: { fen: string }) {
  const notes = usePositionNotes(fen);
  return (
    <Card>
      <CardHeader title="Notes on this position" />
      <CardBody className="flex flex-col gap-4 px-3.5 py-3">
        {notes?.length === 0 && (
          <p className="text-dim">No notes on this position yet.</p>
        )}
        {notes?.map((note) => (
          <article key={note.id}>
            {note.title && <h3 className="font-semibold">{note.title}</h3>}
            <p className="whitespace-pre-wrap">{note.body}</p>
            {note.tags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            )}
          </article>
        ))}
      </CardBody>
    </Card>
  );
}
