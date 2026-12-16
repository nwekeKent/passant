import { QuestionIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useShortcut } from '@/hooks';
import type { Book } from '@/lib/db';

import { useSetGuess } from '../api';

/** Guess the move, on or off for this book. Also on the G key. */
export function GuessToggle({ book }: { book: Book }) {
  const setGuess = useSetGuess(book.id);
  const on = !!book.guess;
  const toggle = () =>
    setGuess.mutate(!on, {
      onError: () => toast("That couldn't be saved on this device."),
    });
  useShortcut('g', toggle);
  return (
    <Button
      aria-pressed={on}
      aria-keyshortcuts="g"
      title="Guess the move (G)"
      onClick={toggle}
      className={on ? 'border-primary text-primary' : undefined}
    >
      <QuestionIcon aria-hidden />
      {on ? (
        'Stop guessing'
      ) : (
        <span>
          Guess<span className="max-sm:sr-only"> the move</span>
        </span>
      )}
    </Button>
  );
}
