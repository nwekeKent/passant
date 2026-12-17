import { create } from 'zustand';

import type { Engine } from '@/lib/engine/engine';
import { backgroundTurn, startBackgroundEngine } from '@/lib/engine/load';
import {
  db,
  givenMoves,
  saveReview,
  treeOf,
  type Game,
  type GameReview,
} from '@/lib/db';
import { loadOpenings } from '@/lib/review/openings';
import { reviewFromLichess, type LichessAnalysis } from '@/lib/review/lichess';
import { checkPositions, reviewGame } from '@/lib/review/run';
import { fetchGame } from '@/lib/services/lichess/games';

import { announce } from './announcer-store';

export type RunningReview = {
  gameId: number;
  done: number;
  /** 0 until the game has been read. */
  total: number;
  state: 'running' | 'failed';
  error?: string;
};

/** Here, not in a page, so a review goes on while you use other screens. */
export const useGameReviewStore = create<{ current?: RunningReview }>()(
  () => ({}),
);

// A write each time would redraw the game list at every move.
const SAVE_EVERY = 8;

// It may have to wait its turn behind an import.
const LICHESS_WAIT_MS = 8000;

/** Lichess's own analysis of one of its games, if there is one. */
async function askLichess(
  game: Game,
  fens: string[],
  signal: AbortSignal,
): Promise<GameReview | undefined> {
  if (game.source !== 'lichess' || !navigator.onLine) return undefined;
  const given = await Promise.race([
    fetchGame(game.sourceId, signal),
    new Promise<undefined>((resolve) => {
      setTimeout(() => resolve(undefined), LICHESS_WAIT_MS);
    }),
  ]);
  return given && typeof given === 'object'
    ? reviewFromLichess(fens, given as LichessAnalysis)
    : undefined;
}

let abort: AbortController | undefined;

const update = (changes: Partial<RunningReview>) =>
  useGameReviewStore.setState(({ current }) => ({
    current: current && { ...current, ...changes },
  }));

/** Review a game, or go on with it. One at a time. */
export async function startGameReview(gameId: number): Promise<void> {
  if (useGameReviewStore.getState().current?.state === 'running') return;
  const control = new AbortController();
  abort = control;
  useGameReviewStore.setState({
    current: { gameId, done: 0, total: 0, state: 'running' },
  });
  announce('Reviewing the game.');
  let engine: Engine | undefined;
  let latest: GameReview | undefined;
  try {
    const game = await db.games.get(gameId);
    if (!game) throw new Error('That game is gone');
    const tree = treeOf(game);
    const fens = [tree.startFen, ...givenMoves(tree).map((n) => n.fenAfter)];
    const given = await askLichess(game, fens, control.signal);
    control.signal.throwIfAborted();
    if (given) {
      await saveReview(gameId, given);
      useGameReviewStore.setState({ current: undefined });
      announce('The review is ready.');
      return;
    }
    update({ total: fens.length });
    const openings = await loadOpenings();
    control.signal.throwIfAborted();
    const started = startBackgroundEngine();
    engine = started;
    control.signal.addEventListener('abort', () => started.stop());
    await reviewGame(fens, {
      engine,
      openings,
      earlier: game.review,
      signal: control.signal,
      turn: () => backgroundTurn(control.signal),
      save: async (review) => {
        latest = review;
        const done = review.positions.length;
        update({ done });
        if (review.finishedAt || done % SAVE_EVERY === 0) {
          await saveReview(gameId, review);
        }
      },
    });
    useGameReviewStore.setState({ current: undefined });
    announce('The review is ready.');
  } catch (error) {
    // Keep what's done, so it can go on from there.
    if (latest) await saveReview(gameId, latest).catch(() => undefined);
    if (control.signal.aborted) {
      useGameReviewStore.setState({ current: undefined });
    } else {
      update({
        state: 'failed',
        error: error instanceof Error ? error.message : 'The engine stopped',
      });
    }
  } finally {
    engine?.dispose();
  }
}

export const stopGameReview = () => abort?.abort();

/**
 * Before retrying mistakes Lichess found: which other moves are as good? Takes
 * a second or so each, once. Without an answer its own choice still counts.
 */
export async function checkMistakes(
  gameId: number,
  indices: number[],
): Promise<void> {
  const game = await db.games.get(gameId);
  if (game?.review?.source !== 'lichess') return;
  const tree = treeOf(game);
  const fens = [tree.startFen, ...givenMoves(tree).map((n) => n.fenAfter)];
  const engine = startBackgroundEngine();
  try {
    const { signal } = new AbortController();
    const checked = checkPositions(game.review, fens, indices, engine, signal);
    await saveReview(gameId, await checked);
  } finally {
    engine.dispose();
  }
}
