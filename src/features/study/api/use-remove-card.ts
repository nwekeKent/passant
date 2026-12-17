import { useMutation } from '@tanstack/react-query';

import { removeCard, restoreCard, type RemovedCard } from '@/lib/db';

/** Stop practising a card. `restore` takes what it gives back, to undo it. */
export function useRemoveCard() {
  const remove = useMutation({
    networkMode: 'always',
    mutationFn: (cardId: number) => removeCard(cardId),
  });
  const restore = useMutation({
    networkMode: 'always',
    mutationFn: (removed: RemovedCard) => restoreCard(removed),
  });
  return { remove, restore };
}
