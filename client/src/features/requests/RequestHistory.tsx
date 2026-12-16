import { useTranslation } from 'react-i18next';
import { QueryState } from '../../components/ui/QueryState';
import { ActivityList } from '../activity/ActivityList';
import { useActivity } from '../activity/queries';

export function RequestHistory({ requestId }: { requestId: number }) {
  const { t } = useTranslation();
  const history = useActivity(requestId);
  return (
    <section aria-labelledby="history-title">
      <h3 id="history-title" className="mb-2 text-sm font-semibold">
        {t('form.history')}
      </h3>
      <div className="max-h-112 overflow-y-auto">
        <QueryState query={history}>{(entries) => <ActivityList entries={entries} />}</QueryState>
      </div>
    </section>
  );
}
