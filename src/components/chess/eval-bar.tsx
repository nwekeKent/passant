import {
  describeScore,
  formatScore,
  shortScore,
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

/** How wide the vertical bar is, in pixels. */
export const EVAL_BAR_WIDTH = 28;

/** Render it only while the engine is on. */
export function EvalBar({
  score,
  direction = 'vertical',
  orientation = 'white',
  className,
}: EvalBarProps) {
  const white = score ? winShare(score) : 0.5;
  const share = `${white * 100}%`;
  const vertical = direction === 'vertical';
  const whiteLeads = white >= 0.5;
  return (
    <div
      role="img"
      aria-label={
        score
          ? `Engine evaluation: ${formatScore(score)}, ${describeScore(score)}`
          : 'Engine evaluation: not ready yet'
      }
      style={vertical ? { width: EVAL_BAR_WIDTH } : undefined}
      className={cn(
        'relative flex overflow-hidden rounded-sm border border-line-strong bg-eval-black',
        !vertical && 'h-3 w-full',
        vertical && (orientation === 'white' ? 'flex-col-reverse' : 'flex-col'),
        className,
      )}
    >
      <div
        className="bg-eval-white transition-[width,height] duration-200 ease-out"
        style={vertical ? { height: share } : { width: share }}
      />
      {/* Even. */}
      <div
        className={cn(
          'absolute bg-primary',
          vertical
            ? 'inset-x-0 top-1/2 h-0.5 -translate-y-1/2'
            : 'inset-y-0 left-1/2 w-0.5 -translate-x-1/2',
        )}
      />
      {vertical && score && (
        <span
          className={cn(
            'absolute inset-x-0 py-1 text-center font-mono text-[10.5px] leading-none font-semibold',
            // At the end of whoever is ahead, so on their colour.
            whiteLeads ? 'text-eval-black' : 'text-eval-white',
            whiteLeads === (orientation === 'white') ? 'bottom-0' : 'top-0',
          )}
        >
          {shortScore(score)}
        </span>
      )}
    </div>
  );
}
