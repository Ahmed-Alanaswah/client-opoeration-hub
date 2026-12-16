import { useTranslation } from 'react-i18next';
import { PRIORITIES, type DashboardMetrics } from '../../api/contracts';
import { Avatar } from '../../components/ui/Avatar';
import { ButtonLink } from '../../components/ui/Button';
import { CARD, Panel } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { routeHref } from '../../hooks/useCurrentRoute';
import { useFormatDuration } from '../../hooks/useFormatDuration';
import { PriorityBadge } from '../requests/PriorityBadge';
import { SlaHealth } from '../sla/SlaHealth';
import { AlertList } from './AlertList';
import { BarList } from './BarList';
import { MetricTile } from './MetricTile';
import { StatusColumns } from './StatusColumns';

/** Every link opens a view that lists exactly the records counted in the figure. */
export function DashboardView({ metrics }: { metrics: DashboardMetrics }) {
  const { t } = useTranslation();
  const formatDuration = useFormatDuration();
  const { requests, sla, integrations, workload, alerts } = metrics;
  const board = (filters?: Record<string, string>) => routeHref('board', filters);
  const note = (value: number, text: string) => (value ? text : t('dashboard.allClear'));

  if (requests.total === 0) {
    return (
      <div className={CARD}>
        <EmptyState
          icon="inbox"
          text={t('dashboard.empty')}
          action={
            <ButtonLink variant="primary" href={board()}>
              {t('dashboard.openBoard')}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const overview = [
    { label: t('dashboard.total'), value: requests.total, href: board() },
    { label: t('dashboard.open'), value: requests.open, href: board({ status: 'open' }) },
    { label: t('dashboard.completed'), value: requests.completed, href: board({ status: 'completed' }) },
    {
      label: t('dashboard.averageResolution'),
      value:
        requests.averageResolutionSeconds === null
          ? t('dashboard.noAverage')
          : formatDuration(requests.averageResolutionSeconds),
      href: board({ status: 'completed' }),
    },
  ];

  return (
    <div className="space-y-5">
      <section aria-labelledby="attention">
        <h2 id="attention" className="sr-only">
          {t('dashboard.attention')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricTile
            label={t('dashboard.overdue')}
            value={sla.breached}
            note={note(sla.breached, t('dashboard.overdueNote'))}
            icon="warning"
            tone="danger"
            href={board({ sla: 'breached' })}
          />
          <MetricTile
            label={t('dashboard.dueSoon')}
            value={sla.due_soon}
            note={note(sla.due_soon, t('dashboard.dueSoonNote'))}
            icon="clock"
            tone="warning"
            href={board({ sla: 'due_soon' })}
          />
          <MetricTile
            label={t('dashboard.unassigned')}
            value={requests.unassigned}
            note={note(requests.unassigned, t('dashboard.unassignedNote'))}
            icon="user-plus"
            tone="warning"
            href={board({ status: 'open', assignee: 'unassigned' })}
          />
          <MetricTile
            label={t('dashboard.failedDeliveries')}
            value={integrations.failed}
            note={note(
              integrations.failed,
              t('dashboard.failedNote', { scheduled: integrations.retryScheduled, final: integrations.finalFailure }),
            )}
            icon="plug"
            tone="danger"
            href={routeHref('integrations', { status: 'failed' })}
          />
        </div>
      </section>

      <section aria-labelledby="overview">
        <h2 id="overview" className="sr-only">
          {t('dashboard.overview')}
        </h2>
        {/* The one-pixel gaps show the frame's colour as dividers, whichever way the cells wrap. */}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line shadow-card xl:grid-cols-4">
          {overview.map(({ label, value, href }) => (
            <a
              key={label}
              href={href}
              className="bg-surface px-4 py-3.5 -outline-offset-2 transition-colors duration-150 hover:bg-canvas sm:px-5"
            >
              <span className="block text-sm text-muted">{label}</span>
              <span className="mt-0.5 block text-lg font-semibold">{value}</span>
            </a>
          ))}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="grid xl:col-span-2">
          <Panel id="sla-health" title={t('sla.healthTitle')} description={t('sla.healthSubtitle')}>
            <SlaHealth sla={sla} />
          </Panel>
        </div>
        <Panel id="alerts" title={t('dashboard.alerts')}>
          <AlertList alerts={alerts} />
        </Panel>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Panel id="by-status" title={t('dashboard.byStatus')}>
          <StatusColumns counts={requests.byStatus} />
        </Panel>
        <Panel id="workload" title={t('dashboard.workload')}>
          <BarList
            rows={workload.map(({ id, name, activeRequests }) => ({
              key: String(id),
              label: (
                <span className="flex min-w-0 items-center gap-2">
                  <Avatar name={name} />
                  <bdi className="truncate">{name}</bdi>
                </span>
              ),
              value: activeRequests,
              href: board({ status: 'open', assignee: String(id) }),
            }))}
          />
        </Panel>
        <Panel id="by-priority" title={t('dashboard.byPriority')}>
          <BarList
            rows={PRIORITIES.map((priority) => ({
              key: priority,
              label: <PriorityBadge priority={priority} />,
              value: requests.byPriority[priority],
              href: board({ priority }),
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
