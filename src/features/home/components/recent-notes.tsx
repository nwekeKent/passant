import { useState } from 'react';
import { Link } from '@tanstack/react-router';

import { NoteCard, NoteSheet } from '@/features/notes';
import type { NoteWithSource } from '@/lib/db';

export function RecentNotes({ notes }: { notes: NoteWithSource[] }) {
  const [editing, setEditing] = useState<NoteWithSource>();
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="recently-saved">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2
          id="recently-saved"
          className="font-serif text-[18px] font-semibold"
        >
          Recently saved
        </h2>
        <Link
          to="/notes"
          className="font-semibold text-primary hover:underline"
        >
          All notes
        </Link>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-[18px]">
        {notes.map((note) => (
          <li key={note.id} className="max-w-[280px]">
            <NoteCard
              note={note}
              onEdit={() => {
                setEditing(note);
                setOpen(true);
              }}
            />
          </li>
        ))}
      </ul>
      {editing && (
        <NoteSheet
          key={editing.id}
          open={open}
          onClose={() => setOpen(false)}
          note={editing}
        />
      )}
    </section>
  );
}
