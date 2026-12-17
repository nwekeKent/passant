import { useMutation } from '@tanstack/react-query';

import { addMistakeCards, type Mistake } from '@/lib/db';
import { checkMistakes } from '@/store/game-review-store';

/** Practise these positions in Study. Gives how many were new. */
export function useAddMistakes(gameId: number) {
  return useMutation({
    networkMode: 'always',
    mutationFn: (mistakes: Mistake[]) => addMistakeCards(gameId, mistakes),
  });
}

/** See which other moves are as good, before mistakes are tried again. */
export function useCheckMistakes(gameId: number) {
  return useMutation({
    networkMode: 'always',
    mutationFn: (indices: number[]) => checkMistakes(gameId, indices),
  });
}
