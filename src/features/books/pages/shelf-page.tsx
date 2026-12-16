import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { BookOpenIcon } from '@phosphor-icons/react';

import { PageHeader } from '@/components/layouts/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { useBooks } from '../api';
import { BookCover } from '../components/book-cover';
import { NewBookForm } from '../components/new-book-form';

export function ShelfPage() {
  const books = useBooks();
  const [adding, setAdding] = useState(false);
  const empty = books?.length === 0;
  return (
    <>
      <PageHeader
        title="Books"
        actions={
          books &&
          !empty &&
          !adding && <Button onClick={() => setAdding(true)}>New book</Button>
        }
      />
      <div className="flex flex-col gap-[22px] p-6 desk:p-7">
        {empty && (
          <Card variant="dashed" className="max-w-2xl px-6 py-8">
            <BookOpenIcon size={22} className="text-primary" aria-hidden />
            <h2 className="mt-3 font-serif text-[18px] font-semibold">
              No books yet
            </h2>
            <p className="mt-1 mb-5 text-dim">
              Name the book you're reading, then paste moves from it. Each
              passage becomes an example you can step through on the board.
            </p>
            <NewBookForm />
          </Card>
        )}
        {adding && !empty && (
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
                    {book.format === 'paste' ? 'Pasted moves' : 'EPUB'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
