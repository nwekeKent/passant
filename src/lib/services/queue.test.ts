import { createQueue, RATE_LIMIT_PAUSE_MS, RateLimitedError } from './queue';

const ok = () => new Response('ok');

describe('request queue', () => {
  it('sends one request at a time per host', async () => {
    const started: string[] = [];
    const release: (() => void)[] = [];
    const request = createQueue((url) => {
      started.push(String(url));
      return new Promise((resolve) => release.push(() => resolve(ok())));
    });
    const a = request('https://one.test/a');
    const b = request('https://one.test/b');
    const other = request('https://two.test/');
    await vi.waitFor(() => expect(started).toHaveLength(2));
    expect(started).toEqual(['https://one.test/a', 'https://two.test/']);
    release[0]();
    await a;
    await vi.waitFor(() => expect(started).toHaveLength(3));
    release.forEach((r) => r());
    await Promise.all([b, other]);
  });

  it('holds the host until a streamed body has been used', async () => {
    const fetcher = vi.fn(async () => ok());
    const request = createQueue(fetcher);
    let finish = () => {};
    const first = request('https://one.test/a', {}, async (response) => {
      await new Promise<void>((resolve) => (finish = resolve));
      return response.text();
    });
    const second = request('https://one.test/b');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(fetcher).toHaveBeenCalledTimes(1);
    finish();
    expect(await first).toBe('ok');
    await second;
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('pauses a host for a minute after a 429', async () => {
    let time = 0;
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockImplementation(async () => ok());
    const request = createQueue(fetcher, () => time);
    const url = 'https://one.test/';
    await expect(request(url)).rejects.toThrow(RateLimitedError);
    await expect(request(url)).rejects.toThrow(RateLimitedError);
    expect(fetcher).toHaveBeenCalledTimes(1);
    time = RATE_LIMIT_PAUSE_MS;
    expect((await request(url)).ok).toBe(true);
  });

  it('carries on after a failure and skips aborted requests', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementation(async () => ok());
    const request = createQueue(fetcher);
    const failed = request('https://one.test/');
    const abort = new AbortController();
    const skipped = request('https://one.test/', { signal: abort.signal });
    abort.abort();
    await expect(failed).rejects.toThrow('offline');
    await expect(skipped).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect((await request('https://one.test/')).ok).toBe(true);
  });
});
