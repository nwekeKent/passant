import { useId, type ReactNode } from 'react';

type SelectSettingProps = {
  label: string;
  hint?: ReactNode;
  value: number;
  options: { value: number; label: string }[];
  disabled?: boolean;
  onChange: (value: number) => void;
};

export function SelectSetting({
  label,
  hint,
  value,
  options,
  disabled,
  onChange,
}: SelectSettingProps) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div className="min-w-0 flex-1 basis-60">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-meta text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-11 min-w-40 rounded-md border border-line-strong bg-card px-2.5 disabled:opacity-50"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type CheckSettingProps = {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function CheckSetting({
  label,
  hint,
  checked,
  onChange,
}: CheckSettingProps) {
  const id = useId();
  return (
    <div>
      <label className="flex min-h-11 w-fit items-center gap-2.5 font-medium">
        <input
          type="checkbox"
          checked={checked}
          aria-describedby={hint ? id : undefined}
          onChange={(event) => onChange(event.target.checked)}
          className="size-4 accent-primary"
        />
        {label}
      </label>
      {hint && (
        <p id={id} className="pl-6.5 text-meta text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
