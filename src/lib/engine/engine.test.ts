import { START_FEN } from '@/lib/chess/position';

import { Engine, type EnginePort } from './engine';
import { chooseBuild } from './load';
import { describeScore, formatScore, shortScore, winShare } from './score';
import { parseInfo, resolvePv } from './uci';

const BLACK_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const OPTIONS = { depth: 10, multiPv: 2 };

class FakePort implements EnginePort {
  sent: string[] = [];
  terminated = false;
  onmessage: EnginePort['onmessage'] = null;
  onerror: EnginePort['onerror'] = null;
  postMessage(message: string) {
    this.sent.push(message);
  }
  terminate() {
    this.terminated = true;
  }
  say(line: string) {
    this.onmessage?.({ data: line } as MessageEvent);
  }
  boot() {
    this.say('uciok');
    this.say('readyok');
  }
  get searches() {
    return this.sent.filter((m) => m.startsWith('go')).length;
  }
}

function setup() {
  const port = new FakePort();
  return { port, engine: new Engine(port, { threads: 4, hashMb: 64 }) };
}
async function collect<T>(lines: AsyncIterable<T>) {
  const out: T[] = [];
  for await (const line of lines) out.push(line);
  return out;
}

describe('Engine', () => {
  it('sets itself up, then streams lines until bestmove', async () => {
    const { port, engine } = setup();
    const result = collect(engine.analyse(START_FEN, OPTIONS));
    expect(port.searches).toBe(0);
    port.boot();
    expect(port.sent).toContain('setoption name Threads value 4');
    expect(port.sent).toContain('setoption name MultiPV value 2');
    expect(port.sent.slice(-2)).toEqual([
      `position fen ${START_FEN}`,
      'go depth 10',
    ]);
    port.say('info depth 1 multipv 1 score cp 30 pv e2e4');
    port.say('info string hello');
    port.say('bestmove e2e4');
    expect(await result).toEqual([
      { rank: 1, depth: 1, score: { cp: 30 }, pv: ['e2e4'] },
    ]);
  });

  it('can stop after some time', () => {
    const { port, engine } = setup();
    port.boot();
    void collect(engine.analyse(START_FEN, { ...OPTIONS, seconds: 8 }));
    expect(port.sent.at(-1)).toBe('go depth 10 movetime 8000');
  });

  it('a new position ends the old one at once and waits for bestmove', async () => {
    const { port, engine } = setup();
    port.boot();
    const first = collect(engine.analyse(START_FEN, OPTIONS));
    const second = collect(engine.analyse(BLACK_FEN, OPTIONS));
    // The first loop is over before the engine has answered.
    expect(await first).toEqual([]);
    expect(port.sent.at(-1)).toBe('stop');
    expect(port.searches).toBe(1);
    port.say('info depth 9 score cp 99 pv e2e4'); // stale
    port.say('bestmove e2e4');
    expect(port.searches).toBe(2);
    port.say('info depth 1 score cp 10 pv e7e5');
    port.say('bestmove e7e5');
    expect(await second).toMatchObject([{ score: { cp: -10 } }]);
  });

  it('runs only the latest of several quick requests', async () => {
    const { port, engine } = setup();
    port.boot();
    void collect(engine.analyse(START_FEN, OPTIONS));
    const skipped = collect(engine.analyse(START_FEN, OPTIONS));
    void collect(engine.analyse(BLACK_FEN, OPTIONS));
    expect(await skipped).toEqual([]);
    port.say('bestmove e2e4');
    expect(port.searches).toBe(2);
    expect(port.sent).toContain(`position fen ${BLACK_FEN}`);
  });

  it('stop() stops the engine and starts nothing else', async () => {
    const { port, engine } = setup();
    port.boot();
    const result = collect(engine.analyse(START_FEN, OPTIONS));
    engine.stop();
    expect(await result).toEqual([]);
    port.say('bestmove e2e4');
    expect(port.sent.at(-1)).toBe('stop');
    expect(port.searches).toBe(1);
  });

  it('reports a worker that fails to start', async () => {
    const { port, engine } = setup();
    const result = collect(engine.analyse(START_FEN, OPTIONS));
    port.onerror?.({} as ErrorEvent);
    await expect(result).rejects.toThrow("couldn't start");
    await expect(collect(engine.analyse(START_FEN, OPTIONS))).rejects.toThrow();
    expect(engine.failed).toBe(true);
    expect(port.terminated).toBe(true);
  });
});

describe('uci', () => {
  it('turns scores to White’s side', () => {
    const line =
      'info depth 12 seldepth 20 multipv 2 score mate 3 nodes 5 pv a b';
    expect(parseInfo(line, 'white')).toMatchObject({
      rank: 2,
      score: { mate: 3 },
    });
    expect(parseInfo(line, 'black')).toMatchObject({ score: { mate: -3 } });
  });

  it('skips bounds and lines without moves', () => {
    expect(
      parseInfo('info depth 5 score cp 1 lowerbound pv e2e4', 'white'),
    ).toBeUndefined();
    expect(parseInfo('info depth 5 currmove e2e4', 'white')).toBeUndefined();
    expect(parseInfo('bestmove e2e4', 'white')).toBeUndefined();
  });

  it('stops a line at the first illegal move', () => {
    expect(
      resolvePv(START_FEN, ['e2e4', 'e7e5', 'e4e5', 'a7a6']).map((m) => m.san),
    ).toEqual(['e4', 'e5']);
  });
});

describe('score', () => {
  it('formats and describes', () => {
    expect(formatScore({ cp: 34 })).toBe('+0.34');
    expect(formatScore({ cp: -120 })).toBe('−1.20');
    expect(formatScore({ cp: 0 })).toBe('0.00');
    expect(formatScore({ mate: -3 })).toBe('#−3');
    expect(describeScore({ cp: 34 })).toBe('slight advantage for White');
    expect(describeScore({ mate: -3 })).toBe('Black mates in 3');
  });

  it('shortens', () => {
    expect(shortScore({ cp: -34 })).toBe('0.3');
    expect(shortScore({ cp: 994 })).toBe('9.9');
    expect(shortScore({ cp: 1234 })).toBe('12');
    expect(shortScore({ mate: -3 })).toBe('#3');
  });

  it('gives White a share between 0 and 1', () => {
    expect(winShare({ cp: 0 })).toBe(0.5);
    expect(winShare({ cp: 300 })).toBeGreaterThan(0.7);
    expect(winShare({ mate: -1 })).toBe(0);
  });
});

describe('chooseBuild', () => {
  it('uses threads only when isolated', () => {
    const navigator = { hardwareConcurrency: 10 };
    expect(chooseBuild({ crossOriginIsolated: true, navigator })).toEqual({
      file: 'stockfish-19-lite.js',
      threads: 2,
      hashMb: 64,
    });
    expect(
      chooseBuild({ navigator: { ...navigator, deviceMemory: 2 } }),
    ).toEqual({
      file: 'stockfish-19-lite-single.js',
      threads: 1,
      hashMb: 32,
    });
  });

  it('takes the number of threads asked for, as far as it can', () => {
    const navigator = { hardwareConcurrency: 8 };
    const isolated = { crossOriginIsolated: true, navigator };
    expect(chooseBuild(isolated, 6).threads).toBe(6);
    expect(chooseBuild(isolated, 12).threads).toBe(8);
    expect(chooseBuild({ navigator }, 6).threads).toBe(1);
  });
});
