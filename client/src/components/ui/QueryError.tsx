import { useTranslation } from 'react-i18next';
import { errorCode } from '../../api/errors';
import { Button } from './Button';
import { Message } from './Message';

export interface QueryStatus {
  error: Error | null;
  isFetching: boolean;
  refetch: () => unknown;
}

export function QueryError({ query }: { query: QueryStatus }) {
  const { t } = useTranslation();
  if (!query.error) return null;
  return (
    <div className="mb-4">
      <Message
        tone="danger"
        action={
          <Button size="sm" icon="refresh" loading={query.isFetching} onClick={() => query.refetch()}>
            {t('common.tryAgain')}
          </Button>
        }
      >
        {t(`errors.${errorCode(query.error)}`)}
      </Message>
    </div>
  );
}
