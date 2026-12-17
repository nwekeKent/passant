import { Engine } from './engine';

export type EngineBuild = {
  /** Script next to its .wasm, served by the plugin in vite.config.ts. */
  file: string;
  threads: number;
  hashMb: number;
};

type Scope = {
  crossOriginIsolated?: boolean;
  navigator?: { hardwareConcurrency?: number; deviceMemory?: number };
};

/** How many threads can be asked for here. */
export function maxThreads(scope: Scope): number {
  const cores = scope.navigator?.hardwareConcurrency ?? 1;
  return scope.crossOriginIsolated === true ? Math.min(cores, 16) : 1;
}

/**
 * Multi-threaded only where SharedArrayBuffer works (ARCHITECTURE.md §10).
 * Without a number of threads in mind, it takes two: more get hot for little.
 */
export function chooseBuild(scope: Scope, wanted = 0): EngineBuild {
  const { hardwareConcurrency = 1, deviceMemory = 8 } = scope.navigator ?? {};
  const isolated = scope.crossOriginIsolated === true;
  return {
    file: isolated ? 'stockfish-19-lite.js' : 'stockfish-19-lite-single.js',
    threads: wanted
      ? Math.min(wanted, maxThreads(scope))
      : isolated
        ? Math.min(Math.max(hardwareConcurrency - 1, 1), 2)
        : 1,
    hashMb: deviceMemory < 4 ? 32 : 64,
  };
}

let shared: { engine: Engine; build: EngineBuild } | undefined;

/** The app's one engine, downloaded and started on first use. */
export function getEngine(threads = 0) {
  const build = chooseBuild(globalThis as Scope, threads);
  if (shared && shared.build.threads !== build.threads) {
    shared.engine.dispose();
    shared = undefined;
  }
  if (!shared || shared.engine.failed) {
    shared = { build, engine: startEngine(build) };
  }
  return shared;
}

function startEngine(build: EngineBuild): Engine {
  return new Engine(
    new Worker(`${import.meta.env.BASE_URL}engine/${build.file}`),
    build,
  );
}

/** Another engine, on one core, for longer work. Dispose of it afterwards. */
export const startBackgroundEngine = () =>
  startEngine(chooseBuild(globalThis as Scope, 1));

// Background work waits while the engine on screen is thinking.
let thinking = 0;
let waiting: (() => void)[] = [];

/** Call it when the engine on screen starts. Returns what to call after. */
export function holdBackground(): () => void {
  thinking++;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--thinking > 0) return;
    for (const go of waiting) go();
    waiting = [];
  };
}

/** Resolves when nothing on screen is thinking, or when `signal` aborts. */
export async function backgroundTurn(signal: AbortSignal): Promise<void> {
  while (thinking > 0 && !signal.aborted) {
    await new Promise<void>((resolve) => {
      waiting.push(resolve);
      signal.addEventListener('abort', () => resolve(), { once: true });
    });
  }
}
