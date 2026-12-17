import type { MoveLabel } from '@/lib/review/classify';

import { MoveBadge } from './move-badge';

export type SideSummary = {
  name: string;
  /** 0–100. Undefined if they didn't move. */
  accuracy?: number;
  counts: Record<MoveLabel, number>;
};

const ROWS: { label: MoveLabel; text: string; className?: string }[] = [
  { label: 'book', text: 'Book' },
  { label: 'best', text: 'Best', className: 'text-ok' },
  { label: 'excellent', text: 'Excellent', className: 'text-ok' },
  { label: 'good', text: 'Good' },
  { label: 'inaccuracy', text: 'Inaccuracy', className: 'text-inaccuracy' },
  { label: 'mistake', text: 'Mistake', className: 'text-mistake' },
  { label: 'blunder', text: 'Blunder', className: 'text-blunder' },
];

const percent = (value?: number) =>
  value === undefined ? '–' : `${value.toFixed(0)}%`;

/** Accuracy for both players, and how many moves there were of each kind. */
export function ReviewSummary({
  white,
  black,
  bestUnknown,
}: {
  white: SideSummary;
  black: SideSummary;
  /** The review can't tell the best move from others as good. */
  bestUnknown?: boolean;
}) {
  const rows = bestUnknown
    ? ROWS.filter(({ label }) => label !== 'best')
    : ROWS;
  return (
    <details className="group">
      <summary className="grid cursor-pointer grid-cols-2 gap-x-3 rounded-sm text-dim">
        {[white, black].map((side, i) => (
          <span key={i} className="flex min-w-0 items-baseline gap-2">
            <span className="truncate">{side.name}</span>
            <span className="text-title font-semibold text-foreground">
              {percent(side.accuracy)}
            </span>
          </span>
        ))}
        <span className="col-span-2 text-meta text-primary underline">
          <span className="group-open:hidden">Accuracy and moves</span>
          <span className="hidden group-open:inline">Hide the moves</span>
        </span>
      </summary>
      <table className="mt-2 w-full">
        <thead className="sr-only">
          <tr>
            <th scope="col">Kind of move</th>
            <th scope="col">{white.name}</th>
            <th scope="col">{black.name}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, text, className }) => (
            <tr key={label}>
              <th scope="row" className="py-0.5 text-left font-normal">
                <MoveBadge label={label} className="mr-2 w-4.5 align-[-4px]" />
                <span className={className}>
                  {bestUnknown && label === 'excellent'
                    ? 'Best or excellent'
                    : text}
                </span>
              </th>
              {[white, black].map(({ counts }, i) => (
                <td key={i} className="w-1/3 text-right font-mono text-data">
                  {counts[label]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
