import { parseInfo, type EngineLine } from './uci';

/** The parts of a Worker the engine uses, so tests can stand in for it. */
export type EnginePort = {
  postMessage(message: string): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  terminate(): void;
};

export type EngineOptions = { threads: number; hashMb: number };

export type AnalyseOptions = {
  depth: number;
  multiPv: number;
  /** Stop after this long, even if it isn't that deep yet. */
  seconds?: number;
};

class Search {
  readonly fen: string;
  readonly options: AnalyseOptions;
  readonly turn: 'white' | 'black';
  private queue: EngineLine[] = [];
  private done = false;
  private error?: Error;
  private wake?: () => void;

  constructor(fen: string, options: AnalyseOptions) {
    this.fen = fen;
    this.options = options;
    this.turn = fen.split(' ')[1] === 'b' ? 'black' : 'white';
  }

  push(line: EngineLine) {
    if (this.done) return;
    this.queue.push(line);
    this.wake?.();
  }

  finish(error?: Error) {
    if (this.done) return;
    this.done = true;
    this.error = error;
    this.wake?.();
  }

  /** Ends the caller's loop at once and drops anything not yet read. */
  cancel() {
    this.queue = [];
    this.finish();
  }

  async *lines(): AsyncGenerator<EngineLine> {
    while (true) {
      while (this.queue.length) yield this.queue.shift()!;
      if (this.error) throw this.error;
      if (this.done) return;
      await new Promise<void>((resolve) => (this.wake = resolve));
    }
  }
}

/**
 * One Stockfish instance. A new analysis replaces the running one: its
 * caller's loop ends immediately, the engine is told to stop, and the new
 * search starts once the engine has confirmed with "bestmove".
 */
export class Engine {
  private port: EnginePort;
  private current?: Search;
  private next?: Search;
  private ready = false;
  private failure?: Error;

  constructor(port: EnginePort, options: EngineOptions) {
    this.port = port;
    port.onmessage = (event) => {
      if (typeof event.data === 'string') this.receive(event.data, options);
    };
    port.onerror = () => this.fail(new Error("The engine couldn't start"));
    port.postMessage('uci');
  }

  get failed(): boolean {
    return this.failure !== undefined;
  }

  /** Lines as they deepen, scores from White's side. */
  analyse(fen: string, options: AnalyseOptions): AsyncIterable<EngineLine> {
    const search = new Search(fen, options);
    if (this.failure) {
      search.finish(this.failure);
    } else {
      this.next?.cancel();
      this.next = search;
      this.stopCurrent();
      this.startNext();
    }
    return search.lines();
  }

  /** Stop computing. The worker stays loaded but idle. */
  stop() {
    this.next?.cancel();
    this.next = undefined;
    this.stopCurrent();
  }

  dispose() {
    this.stop();
    this.port.terminate();
  }

  private stopCurrent() {
    if (!this.current) return;
    this.current.cancel();
    this.port.postMessage('stop');
  }

  private startNext() {
    if (!this.ready || this.current || !this.next) return;
    const search = this.next;
    this.next = undefined;
    this.current = search;
    this.port.postMessage(
      `setoption name MultiPV value ${search.options.multiPv}`,
    );
    this.port.postMessage(`position fen ${search.fen}`);
    const { depth, seconds } = search.options;
    const limit = seconds ? ` movetime ${seconds * 1000}` : '';
    this.port.postMessage(`go depth ${depth}${limit}`);
  }

  private receive(line: string, options: EngineOptions) {
    if (line === 'uciok') {
      this.port.postMessage(`setoption name Threads value ${options.threads}`);
      this.port.postMessage(`setoption name Hash value ${options.hashMb}`);
      this.port.postMessage('isready');
    } else if (line === 'readyok') {
      this.ready = true;
      this.startNext();
    } else if (line.startsWith('bestmove')) {
      this.current?.finish();
      this.current = undefined;
      this.startNext();
    } else if (this.current) {
      const info = parseInfo(line, this.current.turn);
      if (info) this.current.push(info);
    }
  }

  private fail(error: Error) {
    this.failure = error;
    this.current?.finish(error);
    this.next?.finish(error);
    this.current = this.next = undefined;
    this.port.terminate();
  }
}
