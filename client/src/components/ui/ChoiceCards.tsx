import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** A radio group whose options are short enough to compare side by side. */
export function ChoiceCards<T extends string>({
  name,
  legend,
  hideLegend = false,
  options,
  value,
  disabled = false,
  columns,
  onChange,
}: {
  name: string;
  legend: ReactNode;
  hideLegend?: boolean;
  options: { value: T; label: string; icon: IconName }[];
  value: T | undefined;
  disabled?: boolean;
  columns: string;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 text-sm font-medium'}>{legend}</legend>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2.5 rounded-control border border-line bg-surface px-3 py-2.5 text-sm transition duration-150 hover:border-control has-checked:border-accent-solid has-checked:bg-accent-soft has-checked:font-medium has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-solid has-disabled:cursor-default has-disabled:opacity-55"
          >
            <input
              type="radio"
              name={name}
              className="size-4 shrink-0 accent-accent-solid outline-none"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <Icon name={option.icon} className="size-4.5 text-muted" />
            <span className="min-w-0">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
