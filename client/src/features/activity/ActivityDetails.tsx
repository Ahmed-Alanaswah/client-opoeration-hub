import { useTranslation } from 'react-i18next';
import type { ActivityEntry, Priority, Status } from '../../api/contracts';
import { Change } from '../../components/ui/Change';
import { Technical } from '../../components/ui/Technical';

interface FieldChange {
  field: 'customerName' | 'title' | 'description' | 'contactEmail' | 'contactPhone';
  from: string | null;
  to: string | null;
}

/** Explains a stored entry. Canonical values are translated; names, text and raw errors are not. */
export function ActivityDetails({ action, details }: ActivityEntry) {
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
