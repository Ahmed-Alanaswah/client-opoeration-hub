import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, PRIORITIES, STATUSES, type ClientRequest, type Status, type TeamMember } from './api';
import { overdueDays, requestRef, useFormatDateTime } from './format';
import { useUpdateRequest } from './hooks';
import { RequestDialog } from './RequestDialog';
import { FilterSelect, PriorityBadge, QueryState } from './ui';

export function Board() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [editing, setEditing] = useState<ClientRequest | 'new' | null>(null);
  const filtered = Boolean(filters.status || filters.priority);

  const requests = useQuery({
    queryKey: ['requests', filters],
    queryFn: () => api.requests(filters),
    placeholderData: keepPreviousData,
  });
  const team = useQuery({ queryKey: ['team-members'], queryFn: api.teamMembers });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <FilterSelect
          label={t('fields.status')}
          value={filters.status}
          onChange={(status) => setFilters((f) => ({ ...f, status }))}
          options={STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))}
        />
        <FilterSelect
          label={t('fields.priority')}
          value={filters.priority}
          onChange={(priority) => setFilters((f) => ({ ...f, priority }))}
          options={PRIORITIES.map((value) => ({ value, label: t(`priority.${value}`) }))}
        />
        {filtered && (
          <button
            type="button"
            className="text-sm font-medium text-teal-800 underline"
            onClick={() => setFilters({ status: '', priority: '' })}
          >
            {t('board.clearFilters')}
          </button>
        )}
        <button type="button" className="btn-primary ms-auto" onClick={() => setEditing('new')}>
          {t('board.newRequest')}
        </button>
      </div>

      <QueryState query={requests}>
        {(data) => (
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
            {STATUSES.map((status) => {
              const items = data.filter((request) => request.status === status);
              return (
                <section key={status} aria-labelledby={`column-${status}`} className="rounded-lg bg-slate-200/70 p-3">
                  <h2 id={`column-${status}`} className="mb-3 flex justify-between text-sm font-semibold">
                    {t(`status.${status}`)}
                    <span className="font-normal text-slate-600 tabular-nums">{items.length}</span>
                  </h2>
                  {items.length ? (
                    <ul className="space-y-3">
                      {items.map((request) => (
                        <RequestCard
                          key={request.id}
                          request={request}
                          team={team.data ?? []}
                          onOpen={() => setEditing(request)}
                        />
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-sm text-slate-600">
                      {t(filtered ? 'board.emptyFiltered' : 'board.empty')}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </QueryState>

      {editing && (
        <RequestDialog
          request={editing === 'new' ? null : editing}
          team={team.data ?? []}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function RequestCard({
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
  // Until the team list loads, the current owner must still be shown.
  const members = team.length ? team : request.assignee ? [request.assignee] : [];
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
            <option value="">{t('common.unassigned')}</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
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
