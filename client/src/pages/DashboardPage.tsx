import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { QueryState } from '../components/ui/QueryState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { DashboardView } from '../features/dashboard/DashboardView';
import { useDashboard } from '../features/dashboard/queries';
import { useFormatDateTime } from '../hooks/useFormatDateTime';

const TILES = 'grid grid-cols-2 gap-4 xl:grid-cols-4';

export function DashboardPage() {
  const { t } = useTranslation();
  const formatTime = useFormatDateTime({ timeStyle: 'medium' });
  const dashboard = useDashboard();
  return (
    <>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')}>
        {dashboard.data && (
          <p className="text-sm text-muted tabular-nums">
            {t('dashboard.updatedAt', { time: formatTime(dashboard.data.generatedAt) })}
          </p>
        )}
      </PageHeader>
      <QueryState
        query={dashboard}
        skeleton={
          <div className="space-y-5">
            <CardSkeleton count={4} height="h-36" className={TILES} />
            <CardSkeleton count={1} height="h-64" className="grid" />
          </div>
        }
      >
        {(metrics) => <DashboardView metrics={metrics} />}
      </QueryState>
    </>
  );
}
