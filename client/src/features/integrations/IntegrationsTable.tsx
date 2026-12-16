import { useTranslation } from 'react-i18next';
import type { IntegrationEvent } from '../../api/contracts';
import { CARD } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { EmptyState } from '../../components/ui/EmptyState';
import { IntegrationRow } from './IntegrationRow';

const HEADINGS = ['outcome', 'request', 'statusChange', 'lastAttempt', 'details', 'delivery'] as const;

export function IntegrationsTable({ events, filtered }: { events: IntegrationEvent[]; filtered: boolean }) {
  const { t } = useTranslation();
  if (!events.length) {
    return (
      <div className={CARD}>
        <EmptyState icon="send" text={t(filtered ? 'integrations.emptyFiltered' : 'integrations.empty')} />
      </div>
    );
  }
  return (
    <DataTable label={t('integrations.title')} headings={HEADINGS.map((heading) => t(`integrations.${heading}`))}>
      {events.map((event) => (
        <IntegrationRow key={event.id} event={event} columns={HEADINGS.length} />
      ))}
    </DataTable>
  );
}
