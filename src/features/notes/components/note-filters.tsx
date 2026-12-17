import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';

import type { NoteWithSource } from '@/lib/db';
import { cn } from '@/lib/utils';

import { countSources, countTags, type NotesSearch } from '../lib/filter-notes';

/** Tags and sources to narrow the notes by. They combine. */
export function NoteFilters({
  notes,
  search,
}: {
  notes: NoteWithSource[];
  search: NotesSearch;
}) {
  const tags = countTags(notes, search);
  const { books, games } = countSources(notes, search);
  const { tag, book, from } = search;
  return (
    <nav
      aria-label="Filter notes"
      className="flex flex-col gap-5 md:w-52 md:shrink-0"
    >
      {tags.length > 0 && (
        <Group title="Tags">
          <Choice search={{ book, from }} active={!tag}>
            All tags
          </Choice>
          {tags.map((t) => (
            <Choice
              key={t.tag}
              search={{ ...search, tag: t.tag }}
              active={t.tag === tag}
              count={t.count}
            >
              {t.tag}
            </Choice>
          ))}
        </Group>
      )}
      {(books.length > 0 || games !== undefined) && (
        <Group title="From">
          <Choice search={{ tag }} active={!book && !from}>
            Everywhere
          </Choice>
          {books.map((b) => (
            <Choice
              key={b.id}
              search={{ tag, book: b.id }}
              active={b.id === book}
              count={b.count}
            >
              {b.title}
            </Choice>
          ))}
          {games !== undefined && (
            <Choice
              search={{ tag, from: 'games' }}
              active={from === 'games'}
              count={games}
            >
              Analysis
            </Choice>
          )}
        </Group>
      )}
    </nav>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-1.5 eyebrow text-muted-foreground">{title}</h2>
      <ul className="flex flex-wrap gap-1 md:flex-col">{children}</ul>
    </div>
  );
}

function Choice({
  search,
  active,
  count,
  children,
}: {
  search: NotesSearch;
  active: boolean;
  count?: number;
  children: ReactNode;
}) {
  return (
    <li className="min-w-0">
      <Link
        to="/notes"
        search={search}
        activeOptions={{ exact: true }}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'flex min-h-8 items-center gap-3 rounded-md px-2.5 py-1 hover:bg-raised',
          active && 'bg-selection font-semibold',
        )}
      >
        <span className="min-w-0 flex-1 break-words">{children}</span>
        {count !== undefined && (
          <span className="font-mono text-data text-dim">{count}</span>
        )}
      </Link>
    </li>
  );
}
