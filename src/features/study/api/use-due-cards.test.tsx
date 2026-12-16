import 'fake-indexeddb/auto';
import { renderHook, waitFor } from '@testing-library/react';

import { db } from '@/lib/db';
import { endOfDay } from '@/lib/study/scheduler';

import { useStudyDueCount } from './use-due-cards';

const card = (due: number) => ({
  kind: 'find-move' as const,
  refId: 1,
  positionKey: 'k',
  fen: 'f',
  fsrs: { due, stability: 0, difficulty: 0, reps: 0, lapses: 0, state: 0 },
  due,
});

describe('useStudyDueCount', () => {
  beforeEach(() => db.cards.clear());

  it('counts cards due by the end of today, not later ones', async () => {
    const now = Date.now();
    await db.cards.bulkAdd([
      card(now - 1000),
      card(endOfDay(now)),
      card(endOfDay(now) + 1),
    ]);
    const { result } = renderHook(() => useStudyDueCount());
    await waitFor(() => expect(result.current).toBe(2));
  });

  it('is 0 with no cards', async () => {
    const { result } = renderHook(() => useStudyDueCount());
    await waitFor(() => expect(result.current).toBe(0));
  });
});
