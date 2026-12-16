import { useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';

import { db, savePuzzleAttempt } from '@/lib/db';
import {
  countSolved,
  levelOf,
  loadIndex,
  loadLevel,
  type LevelId,
  type Puzzle,
} from '@/lib/puzzles';

export const puzzleKeys = {
  index: ['puzzles', 'index'] as const,
  level: (level: LevelId) => ['puzzles', 'level', level] as const,
};

// The pool comes with the app and doesn't change while it runs.
const fromApp = { staleTime: Infinity, networkMode: 'always' } as const;

export function usePuzzleIndex() {
  return useQuery({
    queryKey: puzzleKeys.index,
    queryFn: loadIndex,
    ...fromApp,
  });
}

export function usePuzzles(level: LevelId) {
  return useQuery({
    queryKey: puzzleKeys.level(level),
    queryFn: () => loadLevel(level),
    ...fromApp,
  });
}

/** What has been tried so far. Undefined while loading. */
export function usePuzzleHistory() {
  const attempts = useLiveQuery(() => db.puzzleAttempts.toArray(), []);
  return useMemo(() => {
    if (!attempts) return undefined;
    const last = attempts.at(-1);
    return {
      solved: countSolved(attempts),
      /** When each puzzle was last tried. */
      seen: new Map(attempts.map((a) => [a.puzzleId, a.at])),
      lastLevel: last && levelOf(last.rating),
    };
  }, [attempts]);
}

export function useSaveAttempt() {
  return useMutation({
    networkMode: 'always',
    mutationFn: ({ puzzle, solved }: { puzzle: Puzzle; solved: boolean }) =>
      savePuzzleAttempt(puzzle, solved),
  });
}
