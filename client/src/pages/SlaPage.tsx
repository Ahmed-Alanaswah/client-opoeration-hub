import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { ButtonLink } from '../components/ui/Button';
import { Panel } from '../components/ui/Card';
import { Icon, type IconName } from '../components/ui/Icon';
import { QueryState } from '../components/ui/QueryState';
import { CardSkeleton, RowsSkeleton } from '../components/ui/Skeleton';
import { useDashboard } from '../features/dashboard/queries';
import { UrgentRequests } from '../features/requests/UrgentRequests';
import { useSlaPolicies } from '../features/sla/queries';
import { SlaHealth } from '../features/sla/SlaHealth';
import { SlaPolicyForm } from '../features/sla/SlaPolicyForm';
import { routeHref } from '../hooks/useCurrentRoute';

const RULES: { key: 'clock' | 'policy' | 'priority' | 'reopen'; icon: IconName }[] = [
  { key: 'clock', icon: 'clock' },
  { key: 'policy', icon: 'pencil' },
  { key: 'priority', icon: 'flag' },
  { key: 'reopen', icon: 'refresh' },
];

export function SlaPage() {
  const { t } = useTranslation();
  const policies = useSlaPolicies();
  const dashboard = useDashboard();
  return (
    <>
      <PageHeader title={t('sla.title')} subtitle={t('sla.subtitle')} />
      <div className="space-y-5">
        <Panel id="policies" title={t('sla.policiesTitle')} description={t('sla.policiesSubtitle')}>
          <QueryState
            query={policies}
            skeleton={<CardSkeleton count={3} height="h-40" className="grid gap-4 md:grid-cols-3" />}
          >
            {(data) => (
              // A saved change remounts the form, so it always starts from the stored values.
              <SlaPolicyForm key={data.map((policy) => policy.updatedAt).join()} policies={data} />
            )}
          </QueryState>
        </Panel>
        <Panel id="sla-health" title={t('sla.healthTitle')} description={t('sla.healthSubtitle')}>
          <QueryState query={dashboard} skeleton={<RowsSkeleton count={2} framed={false} />}>
            {(metrics) => <SlaHealth sla={metrics.sla} />}
          </QueryState>
        </Panel>
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <Panel
            id="urgent"
            title={t('sla.urgentTitle')}
            actions={
              <ButtonLink size="sm" href={routeHref('board', { status: 'open' })}>
                {t('dashboard.openBoard')}
              </ButtonLink>
            }
          >
            <UrgentRequests />
          </Panel>
          <Panel id="sla-rules" title={t('sla.rulesTitle')}>
            <ul className="space-y-3.5 text-sm">
              {RULES.map(({ key, icon }) => (
                <li key={key} className="flex gap-3">
                  <Icon name={icon} className="mt-0.5 size-4.5 text-accent-solid" />
                  {t(`sla.rules.${key}`)}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
