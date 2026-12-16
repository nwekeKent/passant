import { useId } from 'react';

import { BoardEditor } from '@/components/chess';
import { Input } from '@/components/ui/input';
import { checkFen } from '@/lib/chess/setup';
import type { StartSource } from '@/lib/parser';

import type { StartChoice } from '../lib/start';

type StartPickerProps = {
  value: StartChoice;
  onChange: (start: StartChoice) => void;
  /** "Example 2, after 6.Be3". Offers to continue from there. */
  continueLabel?: string;
};

/** Where the pasted moves start from (B7). */
export function StartPicker({
  value,
  onChange,
  continueLabel,
}: StartPickerProps) {
  const id = useId();
  const options: [StartSource, string][] = [
    ['initial', 'New example from move 1'],
    ['fen', 'New example from a FEN'],
    ['setup', 'New example from a board you set up'],
  ];
  if (continueLabel)
    options.unshift(['continued', `Continue ${continueLabel}`]);
  const fen = value.fenText.trim() ? checkFen(value.fenText) : undefined;
  const fenError = fen && 'error' in fen ? fen.error : undefined;

  return (
    <div className="flex flex-col gap-3">
      <fieldset>
        <legend className="mb-1 font-semibold">These moves start from</legend>
        {options.map(([source, label]) => (
          <label
            key={source}
            className="flex min-h-9 items-center gap-2.5 pointer-coarse:min-h-11"
          >
            <input
              type="radio"
              name={`${id}-start`}
              checked={value.source === source}
              onChange={() => onChange({ ...value, source })}
              className="accent-primary"
            />
            {label}
          </label>
        ))}
      </fieldset>

      {value.source === 'fen' && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-fen`} className="font-semibold">
            FEN
          </label>
          <Input
            id={`${id}-fen`}
            value={value.fenText}
            onChange={(e) => onChange({ ...value, fenText: e.target.value })}
            placeholder="4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={fenError ? true : undefined}
            aria-describedby={fenError ? `${id}-fen-error` : undefined}
            className="font-mono text-notation"
          />
          {fenError && (
            <p id={`${id}-fen-error`} role="alert" className="text-error">
              ✗ {fenError}
            </p>
          )}
        </div>
      )}
      {value.source === 'setup' && (
        <div className="max-w-sm">
          <BoardEditor
            value={value.setup}
            onChange={(setup) => onChange({ ...value, setup })}
          />
        </div>
      )}
    </div>
  );
}
