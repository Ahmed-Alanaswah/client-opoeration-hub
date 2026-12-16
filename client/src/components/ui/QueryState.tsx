import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { QueryError, type QueryStatus } from './QueryError';
import { RowsSkeleton } from './Skeleton';

/**
 * Keeps showing existing data when a background refresh fails, with the error above it. While a
 * changed filter is loading, the previous results stay in place and are dimmed.
 */
export function QueryState<T>({
  query,
  skeleton = <RowsSkeleton />,
  children,
}: {
  query: QueryStatus & { data: T | undefined; isPlaceholderData: boolean };
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      <QueryError query={query} />
      {query.data !== undefined && (
        <div
          aria-busy={query.isPlaceholderData}
          className="min-w-0 transition-opacity duration-150 aria-busy:opacity-55"
        >
          {children(query.data)}
        </div>
      )}
      {query.data === undefined && !query.error && (
        <div role="status" className="animate-late">
          <span className="sr-only">{t('common.loading')}</span>
          {skeleton}
        </div>
      )}
    </>
  );
}
