import { formatScore, describeScore, type Score } from '@/lib/engine/score';
import { chances } from '@/lib/review/classify';
import { cn } from '@/lib/utils';

import type { MoveMark } from './move-token';

type EvalGraphProps = {
  /** From White's side, starting with the position before the first move. */
  scores: Score[];
  /** "12…Nf6" for each position after the first. */
  labels: string[];
  /** Moves to mark, by how many moves in they are. */
  marks: { ply: number; mark: MoveMark }[];
  /** Where you are, or undefined when it's not on this line. */
  ply?: number;
  onSelect: (ply: number) => void;
  className?: string;
};

const DOT: Record<MoveMark, string> = {
  inaccuracy: 'bg-mark-inaccuracy',
  mistake: 'bg-mark-mistake',
  blunder: 'bg-mark-blunder',
};

/** Who was better through the game: White's share from below (G3). */
export function EvalGraph({
  scores,
  labels,
  marks,
  ply,
  onSelect,
  className,
}: EvalGraphProps) {
  const last = scores.length - 1;
  if (last < 1) return null;
  const x = (at: number) => (at / last) * 100;
  const y = (at: number) => (1 - chances(scores[at])) * 100;
  const line = scores.map((_, i) => `${x(i)},${y(i)}`).join(' ');
  const at = ply ?? 0;
  const describe = (i: number) =>
    `${i === 0 ? 'Start' : labels[i - 1]}: ${formatScore(scores[i])}, ${describeScore(scores[i])}`;

  return (
    <div
      className={cn(
        'relative h-20 overflow-hidden rounded-sm border border-line-strong bg-eval-black has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
        className,
      )}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <polygon points={`0,100 ${line} 100,100`} className="fill-eval-white" />
      </svg>
      <div className="absolute inset-x-0 top-1/2 h-px bg-primary/70" />
      {marks.map(({ ply: i, mark }) => (
        <span
          key={i}
          aria-hidden
          className={cn(
            'absolute size-2 -translate-1/2 rounded-full ring-1 ring-on-mark',
            DOT[mark],
          )}
          style={{ left: `${x(i)}%`, top: `${clampDot(y(i))}%` }}
        />
      ))}
      {ply !== undefined && (
        <span
          aria-hidden
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-primary"
          style={{ left: `${x(ply)}%` }}
        />
      )}
      {/* A slider underneath it all: press anywhere, or use the arrow keys. */}
      <input
        type="range"
        min={0}
        max={last}
        value={at}
        aria-label="Move in the game"
        aria-valuetext={describe(at)}
        onChange={(event) => onSelect(Number(event.target.value))}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </div>
  );
}

/** Keeps a dot inside the frame when one side is winning. */
const clampDot = (percent: number) => Math.max(7, Math.min(93, percent));
