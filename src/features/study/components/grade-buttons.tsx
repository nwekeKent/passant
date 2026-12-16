import { useShortcut } from '@/hooks';
import { cn } from '@/lib/utils';
import { GRADES, type Grade } from '@/lib/study/scheduler';

type GradeButtonsProps = {
  /** When the card comes back after each grade, e.g. "3 days". */
  intervals: Record<Grade, string>;
  onGrade: (grade: Grade) => void;
  disabled?: boolean;
};

/** How well did it go? Also on keys 1 to 4. */
export function GradeButtons({
  intervals,
  onGrade,
  disabled = false,
}: GradeButtonsProps) {
  const press = (grade: Grade) => {
    if (!disabled) onGrade(grade);
  };
  useShortcut('1', () => press(1));
  useShortcut('2', () => press(2));
  useShortcut('3', () => press(3));
  useShortcut('4', () => press(4));
  return (
    <div
      role="group"
      aria-label="How well did you know it?"
      className="grid grid-cols-4 gap-2"
    >
      {GRADES.map(({ grade, name }) => (
        <button
          key={grade}
          type="button"
          disabled={disabled}
          aria-keyshortcuts={String(grade)}
          onClick={() => press(grade)}
          className={cn(
            'flex min-h-14 flex-col items-center justify-center rounded-md border border-line-strong bg-raised px-1 py-2 hover:bg-selection disabled:opacity-50',
            grade === 1 && 'border-error/50',
            grade === 4 && 'border-ok/50',
          )}
        >
          <span className="font-semibold">{name}</span>
          <span className="font-mono text-data text-dim">
            {intervals[grade]}
          </span>
        </button>
      ))}
    </div>
  );
}
