import { useId, useState } from 'react';
import { XIcon } from '@phosphor-icons/react';

import { Input } from '@/components/ui/input';
import { cleanTags } from '@/lib/db';

type TagFieldProps = {
  tags: string[];
  /** Tags already in use, offered while typing. */
  known: string[];
  onChange: (tags: string[]) => void;
  /** Text that isn't a tag yet, so saving can include it. */
  draft: string;
  onDraft: (draft: string) => void;
};

export function TagField({
  tags,
  known,
  onChange,
  draft,
  onDraft,
}: TagFieldProps) {
  const id = useId();
  const [removed, setRemoved] = useState('');

  function add(text: string) {
    onChange(cleanTags([...tags, ...text.split(',')], known));
    onDraft('');
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        Tags
      </label>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li
              key={tag}
              className="flex items-center rounded-sm bg-selection pl-2 text-meta font-medium text-primary"
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                className="grid size-7 place-items-center rounded-sm hover:text-foreground"
                onClick={() => {
                  onChange(tags.filter((t) => t !== tag));
                  setRemoved(`Removed ${tag}.`);
                  document.getElementById(id)?.focus();
                }}
              >
                <XIcon size={12} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        list={`${id}-known`}
        autoComplete="off"
        aria-describedby={`${id}-help`}
        onChange={({ target, nativeEvent }) => {
          // Picking a suggestion replaces the text without an input type.
          const picked =
            !(nativeEvent as InputEvent).inputType &&
            known.includes(target.value);
          if (picked || target.value.includes(',')) add(target.value);
          else onDraft(target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && draft.trim()) {
            event.preventDefault();
            add(draft);
          }
        }}
      />
      <datalist id={`${id}-known`}>
        {known
          .filter((tag) => !tags.includes(tag))
          .map((tag) => (
            <option key={tag} value={tag} />
          ))}
      </datalist>
      <p id={`${id}-help`} className="text-meta text-muted-foreground">
        Press Enter or a comma after each one.
      </p>
      <p role="status" className="sr-only">
        {removed}
      </p>
    </div>
  );
}
