import { useId, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { useCreateBook } from '../api';

/** Name a book, then go straight to pasting its first moves. */
export function NewBookForm({
  onCancel,
  autoFocus,
}: {
  onCancel?: () => void;
  autoFocus?: boolean;
}) {
  const id = useId();
  const navigate = useNavigate();
  const create = useCreateBook();
  const [title, setTitle] = useState('');

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim()) return;
        create.mutate(title, {
          onSuccess: (bookId) =>
            void navigate({
              to: '/books/$bookId/paste',
              params: { bookId: String(bookId) },
            }),
          onError: () => toast("The book couldn't be saved on this device."),
        });
      }}
    >
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
        <label htmlFor={id} className="font-semibold">
          Book title
        </label>
        <Input
          id={id}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="My System"
          autoComplete="off"
          autoFocus={autoFocus}
        />
      </div>
      <Button
        type="submit"
        variant="primary"
        disabled={!title.trim() || create.isPending}
      >
        Create book
      </Button>
      {onCancel && (
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      )}
    </form>
  );
}
