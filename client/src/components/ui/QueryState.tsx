import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { QueryError, type QueryStatus } from './QueryError';
import { RowsSkeleton } from './Skeleton';

/** Keeps showing existing data when a background refresh fails, with the error above it. */
export function QueryState<T>({
  query,
  skeleton = <RowsSkeleton />,
  children,
}: {
  query: QueryStatus & { data: T | undefined };
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      <QueryError query={query} />
      {query.data !== undefined
        ? children(query.data)
        : !query.error && (
            <div role="status">
              <span className="sr-only">{t('common.loading')}</span>
              {skeleton}
            </div>
          )}
    </>
  );
}
