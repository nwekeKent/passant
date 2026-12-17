import { fromFen, playUci } from '@/lib/chess/position';
import { positionKey } from '@/lib/chess/position-key';
import { DAY, readCache, writeCache } from '@/lib/db/cache';
import { request } from '@/lib/services/queue';

/** Results as they stand on the board, whoever played. */
export type SideResults = { white: number; draws: number; black: number };

export type MasterMove = SideResults & { san: string; rating?: number };

export type MasterGame = {
  id: string;
  white: string;
  black: string;
  result: '1-0' | '0-1' | '½-½';
  year?: number;
};

export type MastersReport = SideResults & {
  /** Most often played first. */
  moves: MasterMove[];
  topGames: MasterGame[];
  /** Moves left out because they aren't legal here. */
  unreadable: number;
};

const TOP_GAMES = 4;
const KEEP_FOR = 30 * DAY;

/** Stepping quickly through moves shouldn't send a request for each. */
const PAUSE_MS = 300;

export class OfflineError extends Error {
  constructor() {
    super('There is no connection');
    this.name = 'OfflineError';
  }
}

/** Lichess wants a login for this now. The app has none. */
export class LoginNeededError extends Error {
  constructor() {
    super('Lichess asks for a login');
    this.name = 'LoginNeededError';
  }
}

type Json = Record<string, unknown>;

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0;

function readResults({ white, draws, black }: Json): SideResults | undefined {
  return isCount(white) && isCount(draws) && isCount(black)
    ? { white, draws, black }
    : undefined;
}

function readGame(data: Json | null): MasterGame[] {
  const name = (player: unknown) => (player as Json | undefined)?.name;
  const { id, winner, year } = data ?? {};
  const white = name(data?.white);
  const black = name(data?.black);
  // The id becomes a link.
  if (typeof id !== 'string' || !/^\w{8}$/.test(id)) return [];
  if (typeof white !== 'string' || typeof black !== 'string') return [];
  return [
    {
      id,
      white,
      black,
      result: winner === 'white' ? '1-0' : winner === 'black' ? '0-1' : '½-½',
      ...(isCount(year) && { year }),
    },
  ];
}

/** Lichess's answer for a position, every move checked, or null if it's odd. */
export function parseMasters(fen: string, data: unknown): MastersReport | null {
  const body = (data ?? {}) as Json;
  const total = readResults(body);
  if (!total || !Array.isArray(body.moves)) return null;
  const pos = fromFen(fen);
  let unreadable = 0;
  const moves = (body.moves as (Json | null)[]).flatMap((move) => {
    const results = move && readResults(move);
    const played = playUci(pos, String(move?.uci));
    if (!results || 'error' in played) {
      unreadable++;
      return [];
    }
    const rating = move.averageRating;
    return {
      san: played.san,
      ...results,
      ...(isCount(rating) && rating > 0 && { rating }),
    };
  });
  const games = Array.isArray(body.topGames) ? (body.topGames as Json[]) : [];
  return { ...total, moves, topGames: games.flatMap(readGame), unreadable };
}

/** What masters played in a position. Only the position is sent. */
export async function fetchMasters(
  fen: string,
  signal?: AbortSignal,
  send: typeof request = request,
): Promise<MastersReport> {
  const query = new URLSearchParams({
    // Without the real move counters: the same position is the same question.
    fen: `${positionKey(fen)} 0 1`,
    topGames: String(TOP_GAMES),
  });
  const response = await send(`https://explorer.lichess.org/masters?${query}`, {
    signal,
  });
  if (response.status === 401) throw new LoginNeededError();
  if (!response.ok) throw new Error(`Lichess answered ${response.status}`);
  const report = parseMasters(fen, await response.json());
  if (!report) throw new Error("Lichess's answer couldn't be read");
  return report;
}

/** As above, from the local cache when it can, which also works offline. */
export async function lookupMasters(
  fen: string,
  signal?: AbortSignal,
  send?: typeof request,
  pause = PAUSE_MS,
): Promise<MastersReport> {
  const key = `masters:${positionKey(fen)}`;
  const cached = await readCache<MastersReport>(key);
  if (cached) return cached;
  if (!navigator.onLine) throw new OfflineError();
  await new Promise((resolve) => setTimeout(resolve, pause));
  signal?.throwIfAborted();
  const report = await fetchMasters(fen, signal, send);
  await writeCache(key, report, KEEP_FOR);
  return report;
}
