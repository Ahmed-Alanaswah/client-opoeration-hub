import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/ui/EmptyState';
import { QueryState } from '../../components/ui/QueryState';
import { RowsSkeleton } from '../../components/ui/Skeleton';
import { requestRef } from '../../lib/format';
import { SlaIndicator } from '../sla/SlaIndicator';
import { PriorityBadge } from './PriorityBadge';
import { useRequests } from './queries';

const SHOWN = 6;

/** Open requests past or near their deadline, the most urgent first. */
export function UrgentRequests() {
  const { t } = useTranslation();
  const open = useRequests({ status: 'open', priority: '', sla: '', assignee: '' });
  return (
    <QueryState query={open} skeleton={<RowsSkeleton count={3} framed={false} />}>
      {({ data, serverTime }) => {
        const urgent = data
          .flatMap((request) => (request.sla && request.sla.status !== 'on_track' ? [{ ...request, sla: request.sla }] : []))
          .sort((a, b) => a.sla.dueAt.localeCompare(b.sla.dueAt));
        if (!urgent.length) return <EmptyState icon="check-circle" text={t('sla.urgentEmpty')} />;
        return (
          <ul className="divide-y divide-line">
            {urgent.slice(0, SHOWN).map((request) => (
              <li key={request.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <p className="min-w-0 wrap-anywhere">
                    <bdi className="font-medium">{request.title}</bdi>
                    <span className="block text-muted">
                      <bdi>{requestRef(request.id)}</bdi> · <bdi>{request.assignee?.name ?? t('common.unassigned')}</bdi>
                    </span>
                  </p>
                  <PriorityBadge priority={request.priority} />
                </div>
                <div className="mt-2">
                  <SlaIndicator sla={request.sla} now={serverTime} />
                </div>
              </li>
            ))}
          </ul>
        );
      }}
    </QueryState>
  );
}
