import { useTranslation } from 'react-i18next';
import { errorCode } from '../../api/errors';

export interface QueryStatus {
  error: Error | null;
  refetch: () => unknown;
}

export function QueryError({ query }: { query: QueryStatus }) {
  const { t } = useTranslation();
  if (!query.error) return null;
  return (
    <div
      role="alert"
      className="mb-4 flex items-center justify-between gap-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950"
    >
      <p>{t(`errors.${errorCode(query.error)}`)}</p>
      <button type="button" className="btn shrink-0" onClick={() => query.refetch()}>
        {t('common.tryAgain')}
      </button>
    </div>
  );
}
