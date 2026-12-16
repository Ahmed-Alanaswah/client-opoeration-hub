import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorCode, type Priority } from './api';

const PRIORITY_STYLES: Record<Priority, string> = {
  high: 'bg-red-700 text-white',
  medium: 'bg-slate-200 text-slate-800',
  low: 'border border-slate-300 text-slate-600',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { t } = useTranslation();
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}>
      {t(`priority.${priority}`)}
    </span>
  );
}

/** Protocol details and raw errors: always left to right, never translated. */
export function Technical({ children }: { children: ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}

/** "from → to" in reading order. Each side is isolated so mixed scripts cannot reorder it. */
export function Change({ from, to }: { from: string; to: string }) {
  return (
    <>
      <bdi>{from}</bdi> <span className="inline-block rtl:-scale-x-100">→</span> <bdi>{to}</bdi>
    </>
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
  const { t } = useTranslation();
  return (
    <>
      {query.error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950"
        >
          <p>{t(`errors.${errorCode(query.error)}`)}</p>
          <button type="button" className="btn shrink-0" onClick={() => query.refetch()}>
            {t('common.tryAgain')}
          </button>
        </div>
      )}
      {query.data !== undefined
        ? children(query.data)
        : !query.error && <p className="py-8 text-center text-sm text-slate-600">{t('common.loading')}</p>}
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
  options: { value: string; label: string }[];
}) {
  const { t } = useTranslation();
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      {label}
      <select className="control w-auto text-slate-900" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('common.all')}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
