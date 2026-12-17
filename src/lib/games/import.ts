import { DAY } from '@/lib/db/cache';
import { getPlayer, playerId, saveImported } from '@/lib/db/players';
import { db as defaultDb, type PassantDB } from '@/lib/db/schema';
import type { Player, Speed } from '@/lib/db/types';
import { streamGames, type GamesQuery } from '@/lib/services/lichess/games';

import { readGamesInWorker } from './client';
import type { ReadGames, Skipped } from './read';

export type ImportPlan = {
  name: string;
  isMe: boolean;
  speeds: Speed[];
  /** The most recent, those played since last time, or those before. */
  kind: 'latest' | 'new' | 'older';
  /** Ignored for `new`, which always fetches everything. */
  max?: number;
};

export type ImportProgress = {
  received: number;
  added: number;
  skipped: Skipped;
};

type Options = {
  signal?: AbortSignal;
  onProgress?: (progress: ImportProgress) => void;
  stream?: typeof streamGames;
  read?: (lines: string[]) => Promise<ReadGames>;
  db?: PassantDB;
};

/** About a second's worth. */
const BATCH = 25;

type Range = Pick<Player, 'oldest' | 'newest' | 'complete'>;

/**
 * How far the games here reach after a run from the newest back. Until it
 * meets what was here before, only the run itself is known to have no gap.
 */
export function joinRanges(run: Range, before: Range): Range {
  if (
    run.oldest === undefined ||
    run.complete ||
    before.newest === undefined ||
    before.oldest === undefined ||
    run.oldest > before.newest
  ) {
    return run;
  }
  return before.oldest < run.oldest ? { ...before, newest: run.newest } : run;
}

/**
 * Lichess files a game under when it started, and sends it once it's over. So
 * "new" starts a little before the newest, or games under way then would
 * never arrive.
 */
const overlap = (speeds: Speed[]) =>
  speeds.includes('correspondence') ? 30 * DAY : DAY / 4;

const sameSpeeds = (a: Speed[], b: Speed[]) =>
  a.length === b.length && a.every((speed) => b.includes(speed));

/**
 * Import a player's games from Lichess, saving as they arrive. If it's stopped
 * or fails, what arrived is kept and the next import carries on from there.
 * Rejects with the reason in both cases.
 */
export async function importGames(
  plan: ImportPlan,
  {
    signal,
    onProgress,
    stream = streamGames,
    read = readGamesInWorker,
    db = defaultDb,
  }: Options = {},
): Promise<ImportProgress> {
  const { name, speeds, max } = plan;
  const id = playerId(name);
  const saved = await getPlayer(id, db);
  const before: Range =
    saved && sameSpeeds(saved.speeds, speeds)
      ? { oldest: saved.oldest, newest: saved.newest, complete: saved.complete }
      : {};
  const kind =
    before.newest === undefined || before.oldest === undefined
      ? 'latest'
      : plan.kind;

  const query: GamesQuery = { name, speeds };
  if (kind === 'new') {
    query.since = Math.max(0, before.newest! - overlap(speeds));
    query.oldestFirst = true;
  } else {
    query.max = max;
    if (kind === 'older') query.until = before.oldest! - 1;
  }

  const progress: ImportProgress = {
    received: 0,
    added: 0,
    skipped: { variants: 0, empty: 0, unreadable: 0 },
  };
  const player: Player = {
    id,
    name: saved?.name ?? name,
    isMe: plan.isMe,
    speeds,
  };
  let run: Range = {};
  let lines: string[] = [];

  async function flush(finished: boolean) {
    const batch = lines;
    lines = [];
    const { games, skipped, times, names } = await read(batch);
    if (times.length) {
      run = {
        oldest: Math.min(run.oldest ?? Infinity, ...times),
        newest: Math.max(run.newest ?? 0, ...times),
      };
    }
    // Asked for everything, or got less than asked for: that was all.
    const complete = finished && (max === undefined || progress.received < max);
    let reach: Range;
    if (kind === 'new') {
      reach = { ...before, newest: Math.max(before.newest!, run.newest ?? 0) };
    } else if (kind === 'older') {
      const oldest = Math.min(before.oldest!, run.oldest ?? Infinity);
      reach = { newest: before.newest, oldest, complete };
    } else {
      reach = joinRanges({ ...run, complete }, before);
    }
    player.name = names[id] ?? player.name;
    progress.added += await saveImported(games, { ...player, ...reach }, db);
    for (const reason of Object.keys(skipped) as (keyof Skipped)[]) {
      progress.skipped[reason] += skipped[reason];
    }
    onProgress?.({ ...progress, skipped: { ...progress.skipped } });
  }

  try {
    await stream(
      query,
      async (line) => {
        lines.push(line);
        progress.received++;
        if (lines.length >= BATCH) await flush(false);
      },
      signal,
    );
  } catch (error) {
    if (lines.length) await flush(false);
    throw error;
  }
  await flush(true);
  return progress;
}
