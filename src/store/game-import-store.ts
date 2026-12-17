import { create } from 'zustand';

import { playerId } from '@/lib/db/players';
import {
  importGames,
  type ImportPlan,
  type ImportProgress,
} from '@/lib/games/import';
import { LichessError } from '@/lib/services/lichess/games';
import { RateLimitedError } from '@/lib/services/queue';

import { announce } from './announcer-store';

export type GameImport = {
  playerId: string;
  name: string;
  kind: ImportPlan['kind'];
  progress: ImportProgress;
  state: 'running' | 'done' | 'stopped' | 'failed';
  /** Why it failed. */
  error?: string;
};

type State = {
  /** The running import, or how the last one went. One at a time. */
  current?: GameImport;
};

/** Here, not in a page, so an import goes on while you use other screens. */
export const useGameImportStore = create<State>()(() => ({}));

let abort: AbortController | undefined;

const update = (changes: Partial<GameImport>) =>
  useGameImportStore.setState(({ current }) => ({
    current: current && { ...current, ...changes },
  }));

function explain(error: unknown): string {
  if (error instanceof LichessError || error instanceof RateLimitedError) {
    return error.message;
  }
  if ((error as Error | undefined)?.name === 'QuotaExceededError') {
    return 'This device has no room for more games.';
  }
  return "The games couldn't be saved on this device.";
}

export async function startGameImport(plan: ImportPlan): Promise<void> {
  if (useGameImportStore.getState().current?.state === 'running') return;
  abort = new AbortController();
  const { signal } = abort;
  useGameImportStore.setState({
    current: {
      playerId: playerId(plan.name),
      name: plan.name,
      kind: plan.kind,
      state: 'running',
      progress: {
        received: 0,
        added: 0,
        skipped: { variants: 0, empty: 0, unreadable: 0 },
      },
    },
  });
  announce(`Importing games of ${plan.name}.`);
  try {
    const progress = await importGames(plan, {
      signal,
      onProgress: (latest) => update({ progress: latest }),
    });
    update({ state: 'done', progress });
  } catch (error) {
    if (signal.aborted) update({ state: 'stopped' });
    else update({ state: 'failed', error: explain(error) });
  }
}

export const stopGameImport = () => abort?.abort();

/** Clear how the last import went. */
export const dismissGameImport = () =>
  useGameImportStore.setState({ current: undefined });
