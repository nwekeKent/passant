import { positionKey } from '@/lib/chess/position-key';
import { DAY, readCache, WEEK, writeCache } from '@/lib/db/cache';
import type { EngineLine } from '@/lib/engine/uci';
import { request } from '@/lib/services/queue';

type CloudEvalResponse = {
  depth: number;
  pvs: ({ moves: string } & ({ cp: number } | { mate: number }))[];
};

export function parseCloudEval(data: unknown): EngineLine[] | null {
  const { depth, pvs } = (data ?? {}) as Partial<CloudEvalResponse>;
  if (typeof depth !== 'number' || !Array.isArray(pvs)) return null;
  const lines = pvs.flatMap((pv, i) => {
    if (typeof pv?.moves !== 'string') return [];
    const score =
      'mate' in pv ? { mate: Number(pv.mate) } : { cp: Number(pv.cp) };
    if (Object.values(score).some(Number.isNaN)) return [];
    return { rank: i + 1, depth, score, pv: pv.moves.split(' ') };
  });
  return lines.length ? lines : null;
}

/**
 * Lichess's stored evaluation of a position, or null if it has none. Only the
 * position is sent. Scores are from White's side.
 */
export async function fetchCloudEval(
  fen: string,
  multiPv: number,
  signal?: AbortSignal,
  send: typeof request = request,
): Promise<EngineLine[] | null> {
  const query = new URLSearchParams({ fen, multiPv: String(multiPv) });
  const response = await send(`https://lichess.org/api/cloud-eval?${query}`, {
    signal,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Lichess answered ${response.status}`);
  return parseCloudEval(await response.json());
}

/** As above, answering from the local cache when it can. */
export async function lookupCloudEval(
  fen: string,
  multiPv: number,
  signal?: AbortSignal,
  send?: typeof request,
): Promise<EngineLine[] | null> {
  const key = `cloud-eval:${multiPv}:${positionKey(fen)}`;
  const cached = await readCache<EngineLine[] | null>(key);
  if (cached !== undefined) return cached;
  const lines = await fetchCloudEval(fen, multiPv, signal, send);
  // Unknown positions may be evaluated later, so misses expire sooner.
  await writeCache(key, lines, lines ? WEEK : DAY);
  return lines;
}
