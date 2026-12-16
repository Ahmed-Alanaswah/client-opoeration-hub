import type { ReactNode } from 'react';

/** A small set of choices on the dark navigation, of which one is always active. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; content: ReactNode; label?: string; lang?: string }[];
  value: string;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-brand-800 p-1 text-sm">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          lang={option.lang}
          title={option.label}
          aria-label={option.label}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="grid min-h-7 place-items-center rounded-md px-2.5 py-1 text-brand-100 transition-colors duration-150 hover:text-white focus-visible:outline-brand-200 aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-brand-900"
        >
          {option.content}
        </button>
      ))}
    </div>
  );
}
