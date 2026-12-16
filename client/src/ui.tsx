import type { ReactNode } from 'react';
import type { Priority } from './api';
import { PRIORITY_LABELS } from './format';

const PRIORITY_STYLES: Record<Priority, string> = {
  high: 'bg-red-700 text-white',
  medium: 'bg-slate-200 text-slate-800',
  low: 'border border-slate-300 text-slate-600',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

/** Keeps showing existing data when a background refresh fails, with the error above it. */
export function QueryState<T>({
  query,
  children,
}: {
  query: { data: T | undefined; error: Error | null; refetch: () => unknown };
  children: (data: T) => ReactNode;
}) {
  return (
    <>
      {query.error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950"
        >
          <p>{query.error.message}</p>
          <button type="button" className="btn shrink-0" onClick={() => query.refetch()}>
            Try again
          </button>
        </div>
      )}
      {query.data !== undefined
        ? children(query.data)
        : !query.error && <p className="py-8 text-center text-sm text-slate-600">Loading…</p>}
    </>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      {label}
      <select className="control w-auto text-slate-900" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
