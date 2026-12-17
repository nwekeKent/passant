import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { useRemoveCard } from '../api';

type StopPractisingProps = { cardId: number; disabled?: boolean };

/** Take a card out of Study for good, with a moment to undo it (S1). */
export function StopPractising({ cardId, disabled }: StopPractisingProps) {
  const { remove, restore } = useRemoveCard();

  // Promises, not callbacks: the next card replaces this one straight away.
  async function stop() {
    try {
      const removed = await remove.mutateAsync(cardId);
      if (!removed) return;
      toast("This card won't come back.", {
        duration: 8000,
        action: {
          label: 'Undo',
          onClick: () =>
            void restore
              .mutateAsync(removed)
              .catch(() => toast("The card couldn't be put back.")),
        },
      });
    } catch {
      toast("The card couldn't be removed.");
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={disabled || remove.isPending || remove.isSuccess}
      onClick={() => void stop()}
    >
      Stop practising this
    </Button>
  );
}
