import { useState } from 'react';
import { TrashIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import type { Example } from '@/lib/db';

import { useDeleteExample } from '../api';
import { exampleTitle } from '../lib/example-title';

/** Delete an example, on the second press. */
export function DeleteExample({ example }: { example: Example }) {
  const [asking, setAsking] = useState(false);
  const remove = useDeleteExample();
  const name = exampleTitle(example);
  if (!asking) {
    return (
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Delete ${name}`}
        className="mr-2"
        onClick={() => setAsking(true)}
      >
        <TrashIcon aria-hidden />
      </Button>
    );
  }
  return (
    <div className="mr-2 flex gap-1">
      <Button
        size="sm"
        variant="danger"
        autoFocus
        aria-label={`Delete ${name} for good`}
        onClick={() =>
          remove.mutate(example.id, {
            onError: () => toast("The example couldn't be deleted."),
          })
        }
      >
        Delete
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
        Keep
      </Button>
    </div>
  );
}
