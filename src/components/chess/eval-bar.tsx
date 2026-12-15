import {
  describeScore,
  formatScore,
  winShare,
  type Score,
} from '@/lib/engine/score';
import { cn } from '@/lib/utils';

type EvalBarProps = {
  /** From White's side. Undefined while the engine is still starting. */
  score?: Score;
  direction?: 'vertical' | 'horizontal';
  /** Which side is at the bottom of the board. */
  orientation?: 'white' | 'black';
  className?: string;
};

/** Render it only while the engine is on. */
export function EvalBar({
  score,
  direction = 'vertical',
  orientation = 'white',
  className,
}: EvalBarProps) {
  const share = `${(score ? winShare(score) : 0.5) * 100}%`;
  const vertical = direction === 'vertical';
  return (
    <div
      role="img"
      aria-label={
        score
          ? `Engine evaluation: ${formatScore(score)}, ${describeScore(score)}`
          : 'Engine evaluation: not ready yet'
      }
      className={cn(
        'flex overflow-hidden rounded-sm border border-line-strong bg-eval-black',
        vertical ? 'w-[9px]' : 'h-[7px] w-full',
        vertical && (orientation === 'white' ? 'flex-col-reverse' : 'flex-col'),
        className,
      )}
    >
      <div
        className="bg-eval-white transition-[width,height] duration-200 ease-out"
        style={vertical ? { height: share } : { width: share }}
      />
    </div>
  );
}
