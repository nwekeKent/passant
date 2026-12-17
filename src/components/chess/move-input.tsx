import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type MoveInputProps = {
  /** Play the move. Return a message if it can't be played. */
  onMove: (move: string) => string | undefined;
};

/**
 * Play a move by typing it, for anyone not using a pointer. Out of sight until
 * it's reached with Tab.
 */
export function MoveInput({ onMove }: MoveInputProps) {
  const id = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();

  return (
    <form
      className="sr-only flex-wrap items-center gap-2 focus-within:not-sr-only focus-within:flex"
      onSubmit={(event) => {
        event.preventDefault();
        const move = value.trim();
        if (!move) return;
        const problem = onMove(move);
        setError(problem);
        if (!problem) setValue('');
      }}
    >
      <label htmlFor={id} className="text-meta text-dim">
        Type a move
      </label>
      <Input
        id={id}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setError(undefined);
        }}
        placeholder="Nf3"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-8 w-24 font-mono text-notation"
      />
      <Button type="submit" size="sm">
        Play
      </Button>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-meta text-error">
          ✗ {error}
        </p>
      )}
    </form>
  );
}
