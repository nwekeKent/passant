import type { Speed } from '@/lib/db/types';
import { RateLimitedError, request } from '@/lib/services/queue';

/** Something to tell the player, as it is. */
export class LichessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LichessError';
  }
}

export type GamesQuery = {
  name: string;
  speeds: Speed[];
  /** Milliseconds, both included. */
  since?: number;
  until?: number;
  /** The most games to send. Without one: all of them. */
  max?: number;
  oldestFirst?: boolean;
};

/** A username, or the address of a Lichess profile. Undefined if neither. */
export function parseUsername(text: string): string | undefined {
  const name = text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?lichess\.org\/@\//i, '')
    .replace(/^@|\/.*$/g, '');
  return /^[a-z0-9][a-z0-9_-]{1,29}$/i.test(name) ? name : undefined;
}

export function gamesUrl(query: GamesQuery): string {
  const { name, speeds, since, until, max, oldestFirst } = query;
  const params = new URLSearchParams({
    // Lichess counts the very fastest games separately.
    perfType: speeds
      .map((speed) => (speed === 'bullet' ? 'ultraBullet,bullet' : speed))
      .join(','),
    pgnInJson: 'true',
    opening: 'true',
    evals: 'true',
    ...(since !== undefined && { since: String(since) }),
    ...(until !== undefined && { until: String(until) }),
    ...(max !== undefined && { max: String(max) }),
    ...(oldestFirst && { sort: 'dateAsc' }),
  });
  return `https://lichess.org/api/games/user/${encodeURIComponent(name)}?${params}`;
}

/**
 * One game, analysis included if Lichess has done one. Only its id is sent.
 * Undefined if it can't be had, for whatever reason.
 */
export async function fetchGame(
  id: string,
  signal?: AbortSignal,
  send: typeof request = request,
): Promise<unknown> {
  const params = 'moves=true&evals=true&opening=true&clocks=false';
  try {
    const response = await send(
      `https://lichess.org/game/export/${encodeURIComponent(id)}?${params}`,
      { signal, headers: { Accept: 'application/json' } },
    );
    return response.ok ? await response.json() : undefined;
  } catch {
    return undefined;
  }
}

/** Each line of a streamed body, as it arrives. */
export async function* readLines(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      rest += decoder.decode(value, { stream: !done });
      const lines = rest.split('\n');
      rest = lines.pop()!;
      for (const line of lines) if (line.trim()) yield line;
      if (done) break;
    }
    if (rest.trim()) yield rest;
  } finally {
    await reader.cancel().catch(() => {});
  }
}

/**
 * A player's games, each as one line of JSON, handed over as they arrive.
 * Only the name and the choices in `query` are sent. Rejects with a
 * LichessError or RateLimitedError to show, or when `signal` aborts.
 */
export async function streamGames(
  query: GamesQuery,
  onLine: (line: string) => Promise<void>,
  signal?: AbortSignal,
  send: typeof request = request,
): Promise<void> {
  let answered = false;
  let saving = false;
  try {
    await send(
      gamesUrl(query),
      { signal, headers: { Accept: 'application/x-ndjson' } },
      async (response) => {
        if (response.status === 404) {
          throw new LichessError(
            `Lichess has no games to share for “${query.name}”. Check the spelling. Closed accounts can't be imported.`,
          );
        }
        if (!response.ok || !response.body) {
          throw new LichessError(
            `Lichess couldn't send the games (error ${response.status}). Try again later.`,
          );
        }
        answered = true;
        for await (const line of readLines(response.body)) {
          signal?.throwIfAborted();
          saving = true;
          await onLine(line);
          saving = false;
        }
      },
    );
  } catch (error) {
    if (
      signal?.aborted ||
      saving ||
      error instanceof LichessError ||
      error instanceof RateLimitedError
    ) {
      throw error;
    }
    throw new LichessError(
      answered
        ? 'The connection was lost.'
        : "Lichess couldn't be reached. Check your connection and try again.",
    );
  }
}
