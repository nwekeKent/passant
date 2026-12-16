import { useId, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cleanTags } from '@/lib/db';

import { useRenameTag } from '../api';

type RenameTagProps = {
  tag: string;
  /** Every tag in use, to spot a merge. */
  known: string[];
  onRenamed: (name: string) => void;
};

/** Rename a tag everywhere, or merge it into another by using its name. */
export function RenameTag({ tag, known, onRenamed }: RenameTagProps) {
  const id = useId();
  const rename = useRenameTag();
  const [name, setName] = useState<string>();
  if (name === undefined) {
    return (
      <Button size="sm" onClick={() => setName(tag)}>
        Rename tag
      </Button>
    );
  }
  const others = known.filter((t) => t !== tag);
  const [wanted] = cleanTags([name], others);
  const merges = others.includes(wanted);
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!wanted) return;
        rename.mutate(
          { from: tag, to: wanted },
          {
            onSuccess: (saved) => {
              toast(
                merges
                  ? `Merged “${tag}” into “${saved}”.`
                  : `Renamed “${tag}” to “${saved}”.`,
              );
              setName(undefined);
              onRenamed(saved);
            },
            onError: () => toast("The tag couldn't be renamed."),
          },
        );
      }}
    >
      <label htmlFor={id} className="sr-only">
        New name for {tag}
      </label>
      <Input
        id={id}
        autoFocus
        value={name}
        autoComplete="off"
        aria-describedby={merges ? `${id}-merge` : undefined}
        onChange={(event) => setName(event.target.value)}
        className="h-8 w-44"
      />
      <Button
        size="sm"
        type="submit"
        disabled={!wanted || wanted === tag || rename.isPending}
      >
        {merges ? 'Merge tags' : 'Save name'}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setName(undefined)}>
        Cancel
      </Button>
      {merges && (
        <p id={`${id}-merge`} className="w-full text-meta text-dim">
          “{wanted}” already exists. All its notes and these will share it, and
          that can't be undone.
        </p>
      )}
    </form>
  );
}
