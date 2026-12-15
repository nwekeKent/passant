import { db as defaultDb, type PassantDB } from './schema';

export const DAY = 24 * 60 * 60 * 1000;
export const WEEK = 7 * DAY;

/** A cached response, or undefined if there's none or it has expired. */
export async function readCache<T>(
  key: string,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<T | undefined> {
  const entry = await db.cache.get(key);
  return entry && entry.expiresAt > now ? (entry.value as T) : undefined;
}

export async function writeCache(
  key: string,
  value: unknown,
  ttl: number,
  db: PassantDB = defaultDb,
  now = Date.now(),
): Promise<void> {
  await db.cache.put({ key, value, expiresAt: now + ttl });
}
