import { useMutation } from '@tanstack/react-query';

import { gradeCard } from '@/lib/db';
import type { Grade } from '@/lib/study/scheduler';

export function useGradeCard() {
  return useMutation({
    networkMode: 'always',
    mutationFn: ({ cardId, grade }: { cardId: number; grade: Grade }) =>
      gradeCard(cardId, grade),
  });
}
