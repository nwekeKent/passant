/** Every call to an outside service goes through here (ARCHITECTURE.md §9). */

export const RATE_LIMIT_PAUSE_MS = 60_000;

export class RateLimitedError extends Error {
  constructor(host: string) {
    super(`${host} asked us to slow down. Try again in a minute.`);
    this.name = 'RateLimitedError';
  }
}

type Lane = { tail: Promise<unknown>; blockedUntil: number };

/**
 * One request at a time per host. After a 429 the host gets no requests for a
 * minute: calls made meanwhile fail at once, so the UI can say why.
 *
 * Without `consume`, the next request may start once the headers are here. With
 * it, a streamed body is read inside, and the next one waits until it's done.
 */
export function createQueue(
  fetcher: typeof fetch = (...args) => fetch(...args),
  now: () => number = Date.now,
) {
  const lanes = new Map<string, Lane>();

  function request(url: string, init?: RequestInit): Promise<Response>;
  function request<T>(
    url: string,
    init: RequestInit,
    consume: (response: Response) => Promise<T>,
  ): Promise<T>;
  function request<T>(
    url: string,
    init: RequestInit = {},
    consume?: (response: Response) => Promise<T>,
  ): Promise<Response | T> {
    const { host } = new URL(url);
    const lane = lanes.get(host) ?? {
      tail: Promise.resolve(),
      blockedUntil: 0,
    };
    lanes.set(host, lane);

    const run = async () => {
      init.signal?.throwIfAborted();
      if (now() < lane.blockedUntil) throw new RateLimitedError(host);
      const response = await fetcher(url, init);
      if (response.status === 429) {
        lane.blockedUntil = now() + RATE_LIMIT_PAUSE_MS;
        throw new RateLimitedError(host);
      }
      return consume ? consume(response) : response;
    };
    const result = lane.tail.then(run);
    // The next request waits for this one whether or not it worked.
    lane.tail = result.catch(() => undefined);
    return result;
  }
  return request;
}

export const request = createQueue();
