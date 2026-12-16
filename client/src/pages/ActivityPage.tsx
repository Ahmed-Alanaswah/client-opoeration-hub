import { useTranslation } from 'react-i18next';
import { QueryState } from '../components/ui/QueryState';
import { ActivityList } from '../features/activity/ActivityList';
import { useActivity } from '../features/activity/queries';

export function ActivityPage() {
  const { t } = useTranslation();
  const activity = useActivity();
  return (
    <>
      <h2 className="text-lg font-semibold">{t('activity.title')}</h2>
      <p className="mb-4 text-sm text-slate-600">{t('activity.subtitle')}</p>
      <QueryState query={activity}>
        {(entries) => (
          <div className="rounded-lg border border-slate-200 bg-white">
            <ActivityList entries={entries} showRequest />
          </div>
        )}
      </QueryState>
    </>
  );
}
