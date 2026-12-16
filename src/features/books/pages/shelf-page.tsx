import { useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { BookOpenIcon } from '@phosphor-icons/react';

import { PageHeader } from '@/components/layouts/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Book } from '@/lib/db';
import { cn } from '@/lib/utils';

import { useBooks } from '../api';
import { BookCover } from '../components/book-cover';
import { NewBookForm } from '../components/new-book-form';
import { useBookImport } from '../hooks/use-book-import';

export function ShelfPage() {
  const books = useBooks();
  const importer = useBookImport();
  const input = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [dragging, setDragging] = useState(false);
  const empty = books?.length === 0;

  const importButton = (
    <Button
      variant="primary"
      disabled={importer.isPending}
      onClick={() => input.current?.click()}
    >
      {importer.isPending ? 'Opening…' : 'Import a book'}
    </Button>
  );

  return (
    <div
      className="flex flex-1 flex-col"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file && !importer.isPending) importer.start(file);
      }}
    >
      <input
        ref={input}
        type="file"
        accept=".epub,.pdf,application/epub+zip,application/pdf"
        aria-label="Choose an EPUB or PDF"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // So choosing the same file again still counts as a change.
          event.target.value = '';
          if (file) importer.start(file);
        }}
      />
      <PageHeader
        title="Books"
        actions={
          books &&
          !empty && (
            <>
              {!adding && (
                <Button onClick={() => setAdding(true)}>
                  Paste without a file
                </Button>
              )}
              {importButton}
            </>
          )
        }
      />
      <div
        className={cn(
          'flex flex-1 flex-col gap-[22px] p-6 desk:p-7',
          dragging && 'bg-selection',
        )}
      >
        <p role="status" className={cn(!importer.isPending && 'sr-only')}>
          {importer.isPending && 'Opening the book. Large files take a moment.'}
        </p>
        {importer.problem && (
          <p role="alert" className="text-error">
            ✗ {importer.problem}
          </p>
        )}
        {importer.duplicate && (
          <Card className="max-w-2xl p-4" aria-label="Already on your shelf">
            <p className="mb-3">
              You already have this file, as{' '}
              <strong>{importer.duplicate.book.title}</strong>.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => importer.open(importer.duplicate!.book.id)}
              >
                Open it
              </Button>
              <Button
                onClick={() => importer.start(importer.duplicate!.file, true)}
              >
                Keep both
              </Button>
              <Button variant="ghost" onClick={importer.dismiss}>
                Cancel
              </Button>
            </div>
          </Card>
        )}

        {empty && (
          <Card variant="dashed" className="max-w-2xl px-6 py-8">
            <BookOpenIcon size={22} className="text-primary" aria-hidden />
            <h2 className="mt-3 font-serif text-[18px] font-semibold">
              No books yet
            </h2>
            <p className="mt-1 mb-5 text-dim">
              Choose an EPUB or PDF, or drop one here. It stays on this device.
              Read it with the board alongside.
            </p>
            <div className="flex flex-wrap gap-2">
              {importButton}
              {!adding && (
                <Button onClick={() => setAdding(true)}>
                  Paste without a file
                </Button>
              )}
            </div>
          </Card>
        )}
        {adding && (
          <Card className="max-w-2xl p-5" aria-label="New book">
            <NewBookForm autoFocus onCancel={() => setAdding(false)} />
          </Card>
        )}
        {books && !empty && (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[22px]">
            {books.map((book) => (
              <li key={book.id} className="max-w-[200px]">
                <Link
                  to="/books/$bookId"
                  params={{ bookId: String(book.id) }}
                  className="group block rounded-sm"
                >
                  <BookCover book={book} />
                  <span className="mt-2 block font-semibold break-words group-hover:underline">
                    {book.title}
                  </span>
                  <span className="text-meta text-muted-foreground">
                    {describe(book)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function describe({ format, progress }: Book): string {
  if (format === 'paste') return 'Pasted moves';
  const name = format === 'pdf' ? 'PDF' : 'EPUB';
  return progress.pct > 0 ? `${name} · ${progress.pct}% read` : name;
}
