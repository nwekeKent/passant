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
 * Without a number of threads in mind, it leaves a core for the app.
 */
export function chooseBuild(scope: Scope, wanted = 0): EngineBuild {
  const { hardwareConcurrency = 1, deviceMemory = 8 } = scope.navigator ?? {};
  const isolated = scope.crossOriginIsolated === true;
  return {
    file: isolated ? 'stockfish-19-lite.js' : 'stockfish-19-lite-single.js',
    threads: wanted
      ? Math.min(wanted, maxThreads(scope))
      : isolated
        ? Math.min(Math.max(hardwareConcurrency - 1, 1), 4)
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
    const worker = new Worker(
      `${import.meta.env.BASE_URL}engine/${build.file}`,
    );
    shared = { build, engine: new Engine(worker, build) };
  }
  return shared;
}
