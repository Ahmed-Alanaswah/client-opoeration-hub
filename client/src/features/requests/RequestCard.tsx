import { useTranslation } from 'react-i18next';
import { STATUSES, type ClientRequest, type Status, type TeamMember } from '../../api/contracts';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CARD } from '../../components/ui/Card';
import { Select } from '../../components/ui/Controls';
import { Icon } from '../../components/ui/Icon';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { SlaIndicator } from '../sla/SlaIndicator';
import { AssigneeOptions } from './AssigneeOptions';
import { useSmartAssign, useUpdateRequest } from './mutations';
import { overdueDays } from './overdue';
import { PriorityBadge } from './PriorityBadge';

export function RequestCard({
  request,
  team,
  now,
  onOpen,
}: {
  request: ClientRequest;
  team: TeamMember[];
  now: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const update = useUpdateRequest(request.id);
  const smartAssign = useSmartAssign(request.id);
  const busy = update.isPending || smartAssign.isPending;
  const pending = update.isPending ? update.variables : undefined;
  const overdue = overdueDays(request);
  const assigneeId = pending?.assigneeId !== undefined ? pending.assigneeId : request.assignee?.id;

  return (
    <li
      aria-busy={busy}
      className={`animate-enter p-3.5 transition duration-200 hover:shadow-raised aria-busy:opacity-70 ${CARD}`}
    >
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="me-0.5 tabular-nums">{requestRef(request.id)}</span>
        <PriorityBadge priority={request.priority} />
        {overdue !== null && <Badge icon="history">{t('overdue.days', { count: overdue })}</Badge>}
        {busy && (
          <span className="ms-auto flex items-center gap-1">
            <Icon name="refresh" className="size-3.5 animate-spin" />
            {t('common.saving')}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onOpen}
            className="-my-1 block w-full rounded-sm py-1 text-start text-sm leading-snug font-semibold wrap-anywhere transition-colors duration-150 hover:text-brand-700 hover:underline"
          >
            <bdi>{request.title}</bdi>
          </button>
          <p className="mt-0.5 text-sm wrap-anywhere text-muted">
            <bdi>{request.customerName}</bdi>
          </p>
        </div>
        <Avatar name={request.assignee?.name ?? null} />
      </div>

      {request.sla && (
        <div className="mt-3">
          <SlaIndicator sla={request.sla} now={now} />
        </div>
      )}

      <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2 text-xs text-muted">
        <label htmlFor={`status-${request.id}`}>{t('fields.status')}</label>
        <Select
          dense
          id={`status-${request.id}`}
          value={pending?.status ?? request.status}
          disabled={busy}
          onChange={(e) => update.mutate({ status: e.target.value as Status })}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`status.${status}`)}
            </option>
          ))}
        </Select>
        <label htmlFor={`assignee-${request.id}`}>{t('fields.assigneeId')}</label>
        <Select
          dense
          id={`assignee-${request.id}`}
          value={assigneeId ?? ''}
          disabled={busy}
          onChange={(e) => update.mutate({ assigneeId: e.target.value ? Number(e.target.value) : null })}
        >
          <AssigneeOptions team={team} current={request.assignee} />
        </Select>
        {!request.assignee && request.status !== 'completed' && (
          <div className="col-start-2">
            <Button size="sm" icon="balance" disabled={busy} onClick={() => smartAssign.mutate()}>
              {t('board.smartAssign')}
            </Button>
          </div>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-t border-line pt-2.5 text-xs text-muted">
        {request.sla && (
          <>
            <dt>{t('board.due')}</dt>
            <dd className="text-end tabular-nums">{formatDateTime(request.sla.dueAt)}</dd>
          </>
        )}
        <dt>{t('board.created')}</dt>
        <dd className="text-end tabular-nums">{formatDateTime(request.createdAt)}</dd>
        <dt>{t('board.updated')}</dt>
        <dd className="text-end tabular-nums">{formatDateTime(request.updatedAt)}</dd>
      </dl>
    </li>
  );
}
