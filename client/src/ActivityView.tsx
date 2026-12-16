import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api, type ActivityEntry, type Priority, type Status } from './api';
import { requestRef, useFormatDateTime } from './format';
import { Change, QueryState, Technical } from './ui';

interface FieldChange {
  field: 'customerName' | 'title' | 'description' | 'contactEmail' | 'contactPhone';
  from: string | null;
  to: string | null;
}

/** Explains a stored entry. Canonical values are translated; names, text and raw errors are not. */
function ActivityDetails({ action, details }: ActivityEntry) {
  const { t } = useTranslation();
  const d = details as Record<string, string | null>;
  const status = (value: string | null) => t(`status.${value as Status}`);
  const priority = (value: string | null) => t(`priority.${value as Priority}`);
  const assignee = (value: string | null) => value ?? t('common.unassigned');

  switch (action) {
    case 'request_created':
      return (
        <>
          <p>
            {t('activity.customer')}: <bdi>{d.customerName}</bdi>
          </p>
          <p>
            {t('fields.priority')}: {priority(d.priority)}
          </p>
          <p>
            {t('fields.assigneeId')}: <bdi>{assignee(d.assignee)}</bdi>
          </p>
        </>
      );
    case 'status_changed':
      return <Change from={status(d.from)} to={status(d.to)} />;
    case 'priority_changed':
      return <Change from={priority(d.from)} to={priority(d.to)} />;
    case 'assignment_changed':
      return <Change from={assignee(d.from)} to={assignee(d.to)} />;
    case 'request_updated':
      return (details.changes as FieldChange[]).map(({ field, from, to }) => (
        <p key={field}>
          {t(`fields.${field}`)}: <Change from={from ?? t('common.none')} to={to ?? t('common.none')} />
        </p>
      ));
    case 'integration_delivered':
      return <Technical>HTTP {d.responseStatus}</Technical>;
    case 'integration_failed':
      return <Technical>{d.error}</Technical>;
  }
}

export function ActivityList({ entries, showRequest = false }: { entries: ActivityEntry[]; showRequest?: boolean }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  if (!entries.length) {
    return <p className="py-8 text-center text-sm text-slate-600">{t('activity.empty')}</p>;
  }
  return (
    <ol className="divide-y divide-slate-200 text-sm">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className={showRequest ? 'grid gap-x-6 px-4 py-3 md:grid-cols-[10rem_16rem_1fr_1fr]' : 'py-2.5'}
        >
          <time dateTime={entry.createdAt} className="text-slate-600 tabular-nums">
            {formatDateTime(entry.createdAt)}
          </time>
          <p className={`font-medium ${entry.action === 'integration_failed' ? 'text-red-700' : ''}`}>
            {t(`activity.actions.${entry.action}`)}
          </p>
          {showRequest && (
            <p className="wrap-anywhere">
              <bdi className="text-slate-600">{requestRef(entry.requestId)}</bdi> <bdi>{entry.requestTitle}</bdi>
            </p>
          )}
          <div className="wrap-anywhere text-slate-700">
            <ActivityDetails {...entry} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ActivityView() {
  const { t } = useTranslation();
  const activity = useQuery({ queryKey: ['activity'], queryFn: () => api.activity() });
  return (
    <>
      <h2 className="text-lg font-semibold">{t('activity.title')}</h2>
      <p className="mb-4 text-sm text-slate-600">{t('activity.subtitle')}</p>
      <QueryState query={activity}>
        {(entries) => (
          <div className="rounded-lg border border-slate-200 bg-white">
            <ActivityList entries={entries} showRequest />
          </div>
        )}
      </QueryState>
    </>
  );
}
