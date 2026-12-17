import { useEffect, useMemo, useState } from 'react';

import { fromFen, gameEnd, type GameEnd } from '@/lib/chess/position';
import { chooseBuild, getEngine, holdBackground } from '@/lib/engine/load';
import type { EngineLine } from '@/lib/engine/uci';
import { lookupCloudEval } from '@/lib/services/lichess/cloud-eval';
import { useSettingsStore } from '@/store/settings-store';

/** Stepping quickly through moves shouldn't send Lichess a request for each. */
const CLOUD_DELAY_MS = 300;

type Analysis = {
  fen: string;
  source: 'local' | 'cloud';
  lines: EngineLine[];
  error?: string;
};

export type EngineState = {
  lines: EngineLine[];
  source: 'local' | 'cloud';
  /** Threads the local engine runs on; undefined while the engine is off. */
  threads?: number;
  /** The game is over here, so there's nothing to analyse. */
  end?: GameEnd;
  error?: string;
};

const IDLE: EngineState = { lines: [], source: 'local' };

/**
 * Analyse the position while `enabled`. The local engine starts at once; if
 * Lichess has a deeper stored evaluation, that replaces it.
 */
export function useEngine(fen: string, enabled: boolean): EngineState {
  const [analysis, setAnalysis] = useState<Analysis>();
  const depth = useSettingsStore((s) => s.engineDepth);
  const seconds = useSettingsStore((s) => s.engineSeconds);
  // Every arrow needs a line of its own, shown or not.
  const multiPv = useSettingsStore((s) =>
    Math.max(s.engineLines, s.engineArrows),
  );
  const threads = useSettingsStore((s) => s.engineThreads);
  const cloudEval = useSettingsStore((s) => s.cloudEval);
  const end = useMemo(() => gameEnd(fromFen(fen)), [fen]);
  const running = enabled && !end;

  useEffect(() => {
    if (!running) return;
    const abort = new AbortController();
    const { engine } = getEngine(threads);
    const release = holdBackground();
    let localDepth = 0;

    const analyse = async () => {
      const lines: EngineLine[] = [];
      try {
        for await (const line of engine.analyse(fen, {
          depth,
          multiPv,
          seconds,
        })) {
          if (abort.signal.aborted) return;
          lines[line.rank - 1] = line;
          localDepth = lines[0]?.depth ?? 0;
          setAnalysis({ fen, source: 'local', lines: lines.filter(Boolean) });
        }
      } catch (error) {
        if (abort.signal.aborted) return;
        setAnalysis({
          fen,
          source: 'local',
          lines: [],
          error: error instanceof Error ? error.message : 'The engine stopped',
        });
      }
    };

    const askCloud = async () => {
      try {
        const lines = await lookupCloudEval(fen, multiPv, abort.signal);
        if (abort.signal.aborted || !lines) return;
        // Only worth it if the local engine wouldn't get as deep.
        if (lines[0].depth < depth || lines[0].depth <= localDepth) return;
        engine.stop();
        setAnalysis({ fen, source: 'cloud', lines });
      } catch {
        // Offline, rate-limited or cancelled: the local engine has it covered.
      }
    };

    void analyse().finally(release);
    const timer =
      cloudEval && navigator.onLine
        ? setTimeout(() => void askCloud(), CLOUD_DELAY_MS)
        : undefined;

    return () => {
      clearTimeout(timer);
      abort.abort();
      engine.stop();
      release();
    };
  }, [fen, running, depth, seconds, multiPv, threads, cloudEval]);

  if (!enabled) return IDLE;
  if (end) return { ...IDLE, end };
  const current = analysis?.fen === fen ? analysis : undefined;
  return {
    lines: current?.lines ?? [],
    source: current?.source ?? 'local',
    error: current?.error,
    threads: chooseBuild(globalThis, threads).threads,
  };
}
