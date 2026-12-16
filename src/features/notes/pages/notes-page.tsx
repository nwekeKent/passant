import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { TagIcon } from '@phosphor-icons/react';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { NoteWithSource } from '@/lib/db';

import { useNotes, useTagNames } from '../api';
import { NoteCard } from '../components/note-card';
import { NoteFilters } from '../components/note-filters';
import { NoteSheet } from '../components/note-sheet';
import { RenameTag } from '../components/rename-tag';
import { filterNotes, type NotesSearch } from '../lib/filter-notes';

export function NotesPage({ search }: { search: NotesSearch }) {
  const navigate = useNavigate();
  const notes = useNotes();
  const tags = useTagNames();
  const [editing, setEditing] = useState<NoteWithSource>();
  const [open, setOpen] = useState(false);
  const shown = notes && filterNotes(notes, search);
  const { tag } = search;

  return (
    <>
      <PageHeader title="Notes" />
      <div className="p-6 desk:p-7">
        {notes?.length === 0 && (
          <Card variant="dashed" className="max-w-2xl px-6 py-8">
            <TagIcon size={22} className="text-primary" aria-hidden />
            <h2 className="mt-3 font-serif text-[18px] font-semibold">
              No notes yet
            </h2>
            <p className="mt-1 mb-5 text-dim">
              Open a book or a game, find a position worth keeping, and press
              “Save position”. The note comes back whenever that position does.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/books"
                className={buttonVariants({ variant: 'primary' })}
              >
                Go to your books
              </Link>
              <Link to="/analysis" className={buttonVariants()}>
                Go to your games
              </Link>
            </div>
          </Card>
        )}
        {notes && shown && notes.length > 0 && (
          <div className="flex flex-col gap-6 md:flex-row md:gap-8">
            <NoteFilters notes={notes} search={search} />
            <div className="min-w-0 flex-1">
              <div className="mb-4 flex min-h-8 flex-wrap items-center gap-3">
                <p role="status" className="text-dim">
                  {shown.length} {shown.length === 1 ? 'note' : 'notes'}
                </p>
                {tag && tags.includes(tag) && (
                  <RenameTag
                    key={tag}
                    tag={tag}
                    known={tags}
                    onRenamed={(name) =>
                      void navigate({
                        to: '/notes',
                        search: { ...search, tag: name },
                        replace: true,
                      })
                    }
                  />
                )}
              </div>
              {shown.length === 0 && (
                <p className="text-dim">
                  No notes match both filters.{' '}
                  <Link to="/notes" className="text-primary underline">
                    Show all notes
                  </Link>
                </p>
              )}
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-[18px]">
                {shown.map((note) => (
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
            </div>
          </div>
        )}
      </div>
      {editing && (
        <NoteSheet
          key={editing.id}
          open={open}
          onClose={() => setOpen(false)}
          note={editing}
        />
      )}
    </>
  );
}
