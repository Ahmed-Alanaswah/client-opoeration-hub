import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { CARD } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { QueryState } from '../components/ui/QueryState';
import { ActivityByDay } from '../features/activity/ActivityByDay';
import { useActivity } from '../features/activity/queries';

export function ActivityPage() {
  const { t } = useTranslation();
  const activity = useActivity();
  return (
    <>
      <PageHeader title={t('activity.title')} subtitle={t('activity.subtitle')} />
      <QueryState query={activity}>
        {(entries) =>
          entries.length ? (
            <ActivityByDay entries={entries} />
          ) : (
            <div className={CARD}>
              <EmptyState icon="pulse" text={t('activity.empty')} />
            </div>
          )
        }
      </QueryState>
    </>
  );
}
