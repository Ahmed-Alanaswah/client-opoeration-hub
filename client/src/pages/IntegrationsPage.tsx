import { useTranslation } from 'react-i18next';
import { INTEGRATION_STATUSES } from '../api/contracts';
import { PageHeader } from '../components/layout/PageHeader';
import { FilterSelect } from '../components/ui/FilterSelect';
import { QueryState } from '../components/ui/QueryState';
import { useDashboard } from '../features/dashboard/queries';
import { IntegrationsTable } from '../features/integrations/IntegrationsTable';
import { useIntegrationEvents } from '../features/integrations/queries';
import { RecoverySummary } from '../features/integrations/RecoverySummary';
import { SimulationControl } from '../features/integrations/SimulationControl';
import { useRouteFilters } from '../hooks/useCurrentRoute';

export function IntegrationsPage() {
  const { t } = useTranslation();
  const [{ status }, setFilters] = useRouteFilters('integrations', ['status']);
  const events = useIntegrationEvents(status);
  const dashboard = useDashboard();

  return (
    <>
      <PageHeader title={t('integrations.title')} subtitle={t('integrations.subtitle')}>
        <div className="flex w-full sm:w-48">
          <FilterSelect
            label={t('integrations.outcome')}
            value={status}
            onChange={(value) => setFilters({ status: value })}
            options={INTEGRATION_STATUSES.map((value) => ({ value, label: t(`integrations.status.${value}`) }))}
          />
        </div>
      </PageHeader>
      <SimulationControl />
      {dashboard.data && <RecoverySummary {...dashboard.data.integrations} />}
      <QueryState query={events}>
        {(data) => <IntegrationsTable events={data} filtered={Boolean(status)} />}
      </QueryState>
    </>
  );
}
