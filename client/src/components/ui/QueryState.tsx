import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { QueryError, type QueryStatus } from './QueryError';

/** Keeps showing existing data when a background refresh fails, with the error above it. */
export function QueryState<T>({
  query,
  children,
}: {
  query: QueryStatus & { data: T | undefined };
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      <QueryError query={query} />
      {query.data !== undefined
        ? children(query.data)
        : !query.error && <p className="py-8 text-center text-sm text-slate-600">{t('common.loading')}</p>}
    </>
  );
}
