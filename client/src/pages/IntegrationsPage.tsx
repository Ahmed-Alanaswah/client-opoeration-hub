import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { INTEGRATION_STATUSES } from '../api/contracts';
import { FilterSelect } from '../components/ui/FilterSelect';
import { QueryState } from '../components/ui/QueryState';
import { IntegrationsTable } from '../features/integrations/IntegrationsTable';
import { useIntegrationEvents } from '../features/integrations/queries';
import { SimulationControl } from '../features/integrations/SimulationControl';

export function IntegrationsPage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState('');
  const events = useIntegrationEvents(status);

  return (
    <>
      <SimulationControl />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{t('integrations.title')}</h2>
          <p className="text-sm text-slate-600">{t('integrations.subtitle')}</p>
        </div>
        <FilterSelect
          label={t('integrations.outcome')}
          value={status}
          onChange={setStatus}
          options={INTEGRATION_STATUSES.map((value) => ({ value, label: t(`integrations.status.${value}`) }))}
        />
      </div>
      <QueryState query={events}>
        {(data) => <IntegrationsTable events={data} filtered={Boolean(status)} />}
      </QueryState>
    </>
  );
}
