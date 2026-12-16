import { useTranslation } from 'react-i18next';
import { STATUSES, type ClientRequest, type Status, type TeamMember } from '../../api/contracts';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { AssigneeOptions } from './AssigneeOptions';
import { useUpdateRequest } from './mutations';
import { overdueDays } from './overdue';
import { PriorityBadge } from './PriorityBadge';

export function RequestCard({
  request,
  team,
  onOpen,
}: {
  request: ClientRequest;
  team: TeamMember[];
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const update = useUpdateRequest(request.id);
  const pending = update.isPending ? update.variables : undefined;
  const overdue = overdueDays(request);
  const assigneeId = pending?.assigneeId !== undefined ? pending.assigneeId : request.assignee?.id;

  return (
    <li className="rounded-md border border-slate-200 bg-white p-3" aria-busy={update.isPending}>
      <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-600">
        <span className="tabular-nums">{requestRef(request.id)}</span>
        <PriorityBadge priority={request.priority} />
        {overdue !== null && (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-900">
            {t('overdue.days', { count: overdue })}
          </span>
        )}
        {update.isPending && <span className="ms-auto">{t('common.saving')}</span>}
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="block w-full text-start text-sm font-medium wrap-anywhere hover:underline"
      >
        <bdi>{request.title}</bdi>
      </button>
      <p className="text-sm wrap-anywhere text-slate-600">
        <bdi>{request.customerName}</bdi>
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-600">
          {t('fields.status')}
          <select
            className="control mt-0.5 text-slate-900"
            value={pending?.status ?? request.status}
            disabled={update.isPending}
            onChange={(e) => update.mutate({ status: e.target.value as Status })}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`status.${status}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-600">
          {t('fields.assigneeId')}
          <select
            className="control mt-0.5 text-slate-900"
            value={assigneeId ?? ''}
            disabled={update.isPending}
            onChange={(e) => update.mutate({ assigneeId: e.target.value ? Number(e.target.value) : null })}
          >
            <AssigneeOptions team={team} current={request.assignee} />
          </select>
        </label>
      </div>

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-2 text-xs text-slate-600">
        <dt>{t('board.created')}</dt>
        <dd>{formatDateTime(request.createdAt)}</dd>
        <dt>{t('board.updated')}</dt>
        <dd>{formatDateTime(request.updatedAt)}</dd>
      </dl>
    </li>
  );
}
