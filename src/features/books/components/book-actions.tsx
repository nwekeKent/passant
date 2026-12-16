import { useId, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { Book } from '@/lib/db';

import { useDeleteBook, useRenameBook } from '../api';

/** Rename or delete a book. Deleting asks first. */
export function BookActions({ book }: { book: Book }) {
  const id = useId();
  const navigate = useNavigate();
  const rename = useRenameBook(book.id);
  const remove = useDeleteBook();
  const [open, setOpen] = useState<'rename' | 'delete'>();
  const [title, setTitle] = useState(book.title);

  if (open === 'rename') {
    return (
      <form
        className="flex max-w-xl flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim()) return;
          rename.mutate(title, {
            onSuccess: () => setOpen(undefined),
            onError: () => toast("The title couldn't be saved."),
          });
        }}
      >
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
          <label htmlFor={id} className="font-semibold">
            Book title
          </label>
          <Input
            id={id}
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={!title.trim()}>
          Save title
        </Button>
        <Button variant="ghost" onClick={() => setOpen(undefined)}>
          Cancel
        </Button>
      </form>
    );
  }
  if (open === 'delete') {
    return (
      <Card
        role="alertdialog"
        aria-labelledby={id}
        className="max-w-xl border-error/30 p-4"
      >
        <p id={id} className="font-semibold">
          Delete “{book.title}” and its examples?
        </p>
        <p className="mt-1 mb-4 text-dim">
          This can't be undone. Your notes are kept. You can{' '}
          <Link to="/settings" className="text-primary hover:underline">
            export your data first
          </Link>
          .
        </p>
        <div className="flex gap-2">
          <Button
            variant="danger"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(book.id, {
                onSuccess: () => {
                  toast(`Deleted “${book.title}”.`);
                  void navigate({ to: '/books' });
                },
                onError: () => toast("The book couldn't be deleted."),
              })
            }
          >
            Delete book
          </Button>
          <Button autoFocus onClick={() => setOpen(undefined)}>
            Keep it
          </Button>
        </div>
      </Card>
    );
  }
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          setTitle(book.title);
          setOpen('rename');
        }}
      >
        Rename book
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen('delete')}>
        Delete book
      </Button>
    </div>
  );
}
