import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ParsedToken } from '@/lib/parser';
import { cn } from '@/lib/utils';

/** Say what an unreadable piece of text is: a move, or not one (B6). */
export function FixForm({
  token,
  onFix,
  className,
}: {
  token: ParsedToken;
  onFix: (fix: string | null) => void;
  className?: string;
}) {
  const id = useId();
  const [value, setValue] = useState('');
  const suggestions = token.suggestions ?? [];
  return (
    <form
      className={cn('flex flex-wrap items-center gap-2', className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) onFix(value.trim());
      }}
    >
      <label htmlFor={id} className="text-meta text-dim">
        {token.missing ? 'Type what comes before' : 'Type the move'}
      </label>
      <Input
        id={id}
        data-fix-input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="h-8 w-28 font-mono text-notation"
      />
      <Button type="submit" size="sm" disabled={!value.trim()}>
        Use this
      </Button>
      <Button size="sm" variant="ghost" onClick={() => onFix(null)}>
        Not a move
      </Button>
      {suggestions.length > 0 && (
        <div className="flex basis-full flex-wrap items-center gap-2">
          <span className="text-meta text-dim">
            {token.missing ? 'In this text:' : 'Legal here:'}
          </span>
          {suggestions.map((san) => (
            <Button
              key={san}
              size="sm"
              className="font-mono text-notation"
              onClick={() => onFix(san)}
            >
              {san}
            </Button>
          ))}
        </div>
      )}
    </form>
  );
}
