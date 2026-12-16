import { useTranslation } from 'react-i18next';
import { CARD } from './Card';

const block = 'animate-pulse rounded-control bg-sunken';

/** Placeholders shaped like the content, so the page does not jump when it arrives. */
export function CardSkeleton({ count, className, height }: { count: number; className: string; height: string }) {
  return (
    <div aria-hidden className={className}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`flex flex-col justify-between p-5 ${CARD} ${height}`}>
          <div className={`h-3.5 w-1/2 ${block}`} />
          <div className={`h-7 w-1/4 ${block}`} />
          <div className={`h-3 w-3/4 ${block}`} />
        </div>
      ))}
    </div>
  );
}

/** Stands in for a page whose file is still downloading. */
export function PageSkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status" className="animate-late">
      <span className="sr-only">{t('common.loading')}</span>
      <div aria-hidden className="mb-6">
        <div className={`h-8 w-64 max-w-full ${block}`} />
        <div className={`mt-2 h-4 w-96 max-w-full ${block}`} />
      </div>
      <RowsSkeleton />
    </div>
  );
}

export function RowsSkeleton({ count = 5, framed = true }: { count?: number; framed?: boolean }) {
  return (
    <div aria-hidden className={`divide-y divide-line ${framed ? CARD : ''}`}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-4">
          <div className={`size-8 ${block}`} />
          <div className={`h-3.5 w-1/3 ${block}`} />
          <div className={`ms-auto h-3.5 w-1/5 ${block}`} />
        </div>
      ))}
    </div>
  );
}
