import { RateLimitedError, type request } from '@/lib/services/queue';

import { gamesUrl, parseUsername, readLines, streamGames } from './games';

const encode = (text: string) => new TextEncoder().encode(text);

function body(chunks: (Uint8Array | Error)[]) {
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks.shift();
      if (!next) controller.close();
      else if (next instanceof Error) controller.error(next);
      else controller.enqueue(next);
    },
  });
}

const answer = (response: Response) =>
  ((_url: string, _init: RequestInit, use: (r: Response) => unknown) =>
    use(response)) as unknown as typeof request;

const query = { name: 'kent', speeds: ['blitz' as const] };

async function collect(chunks: (Uint8Array | Error)[]) {
  const lines: string[] = [];
  for await (const line of readLines(body(chunks))) lines.push(line);
  return lines;
}

describe('parseUsername', () => {
  it.each([
    [' Dr_Nykterstein ', 'Dr_Nykterstein'],
    ['https://lichess.org/@/thibault/all', 'thibault'],
    ['lichess.org/@/thibault', 'thibault'],
    ['@thibault', 'thibault'],
  ])('reads %s', (text, name) => expect(parseUsername(text)).toBe(name));

  it.each(['', 'a', 'two words', 'https://example.com/me', '-x'])(
    'refuses %j',
    (text) => expect(parseUsername(text)).toBeUndefined(),
  );
});

it('gamesUrl asks for the fastest games with bullet', () => {
  const url = new URL(
    gamesUrl({
      name: 'kent',
      speeds: ['bullet', 'rapid'],
      since: 5,
      oldestFirst: true,
    }),
  );
  expect(url.pathname).toBe('/api/games/user/kent');
  expect(url.searchParams.get('perfType')).toBe('ultraBullet,bullet,rapid');
  expect(url.searchParams.get('since')).toBe('5');
  expect(url.searchParams.get('sort')).toBe('dateAsc');
  expect(url.searchParams.has('max')).toBe(false);
});

describe('readLines', () => {
  it('joins lines and letters split between chunks', async () => {
    const bytes = encode('{"a":"é"}\n{"b":1}\n\n{"c":2}');
    const single = [...bytes].map((byte) => new Uint8Array([byte]));
    expect(await collect(single)).toEqual(['{"a":"é"}', '{"b":1}', '{"c":2}']);
  });

  it('never yields half a line when the stream breaks', async () => {
    const lines: string[] = [];
    const broken = body([encode('one\ntw'), new Error('gone')]);
    await expect(async () => {
      for await (const line of readLines(broken)) lines.push(line);
    }).rejects.toThrow('gone');
    expect(lines).toEqual(['one']);
  });
});

describe('streamGames', () => {
  const none = async () => {};

  it('explains what went wrong', async () => {
    const missing = answer(new Response('', { status: 404 }));
    await expect(streamGames(query, none, undefined, missing)).rejects.toThrow(
      'no games to share for “kent”',
    );
    const down = answer(new Response('', { status: 502 }));
    await expect(streamGames(query, none, undefined, down)).rejects.toThrow(
      'error 502',
    );
    const offline = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(streamGames(query, none, undefined, offline)).rejects.toThrow(
      "couldn't be reached",
    );
    const broken = answer(new Response(body([encode('x\n'), new TypeError()])));
    await expect(streamGames(query, none, undefined, broken)).rejects.toThrow(
      'connection was lost',
    );
    const slow = vi.fn().mockRejectedValue(new RateLimitedError('lichess.org'));
    await expect(streamGames(query, none, undefined, slow)).rejects.toThrow(
      RateLimitedError,
    );
  });

  it("doesn't blame the connection when saving fails", async () => {
    const full = async () => {
      throw new Error('disk full');
    };
    await expect(
      streamGames(query, full, undefined, answer(new Response('x\n'))),
    ).rejects.toThrow('disk full');
  });
});
