import { useQuery } from '@tanstack/react-query';
import { api, type ActivityEntry, type Priority, type Status } from './api';
import { formatDateTime, PRIORITY_LABELS, requestRef, STATUS_LABELS } from './format';
import { QueryState } from './ui';

const FIELD_LABELS: Record<string, string> = {
  customerName: 'Customer name',
  title: 'Title',
  description: 'Description',
  contactEmail: 'Contact email',
  contactPhone: 'Contact phone',
};

/** Turns a stored entry into a heading and the lines that explain it. */
function describe({ action, details }: ActivityEntry): { heading: string; lines: string[] } {
  const d = details as Record<string, string | number | null>;
  switch (action) {
    case 'request_created':
      return {
        heading: 'Request created',
        lines: [
          `Customer: ${d.customerName}`,
          `Priority: ${PRIORITY_LABELS[d.priority as Priority]}`,
          `Assignee: ${d.assignee ?? 'Unassigned'}`,
        ],
      };
    case 'status_changed':
      return {
        heading: 'Status changed',
        lines: [`${STATUS_LABELS[d.from as Status]} → ${STATUS_LABELS[d.to as Status]}`],
      };
    case 'priority_changed':
      return {
        heading: 'Priority changed',
        lines: [`${PRIORITY_LABELS[d.from as Priority]} → ${PRIORITY_LABELS[d.to as Priority]}`],
      };
    case 'assignment_changed':
      return {
        heading: 'Assignment changed',
        lines: [`${d.from ?? 'Unassigned'} → ${d.to ?? 'Unassigned'}`],
      };
    case 'request_updated': {
      const changes = details.changes as { field: string; from: string | null; to: string | null }[];
      return {
        heading: 'Details updated',
        lines: changes.map((c) => `${FIELD_LABELS[c.field]}: ${c.from ?? 'none'} → ${c.to ?? 'none'}`),
      };
    }
    case 'integration_delivered':
      return { heading: 'External notification delivered', lines: [`HTTP ${d.responseStatus}`] };
    case 'integration_failed':
      return { heading: 'External notification failed', lines: [String(d.error)] };
    default:
      return { heading: action, lines: [] };
  }
}

export function ActivityList({ entries, showRequest = false }: { entries: ActivityEntry[]; showRequest?: boolean }) {
  if (!entries.length) {
    return <p className="py-8 text-center text-sm text-slate-600">No activity yet</p>;
  }
  return (
    <ol className="divide-y divide-slate-200 text-sm">
      {entries.map((entry) => {
        const { heading, lines } = describe(entry);
        return (
          <li
            key={entry.id}
            className={showRequest ? 'grid gap-x-6 px-4 py-3 md:grid-cols-[10rem_16rem_1fr_1fr]' : 'py-2.5'}
          >
            <time dateTime={entry.createdAt} className="text-slate-600 tabular-nums">
              {formatDateTime(entry.createdAt)}
            </time>
            <p className={`font-medium ${entry.action === 'integration_failed' ? 'text-red-700' : ''}`}>{heading}</p>
            {showRequest && (
              <p className="wrap-anywhere">
                <span className="text-slate-600">{requestRef(entry.requestId)}</span> {entry.requestTitle}
              </p>
            )}
            <div className="wrap-anywhere text-slate-700">
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ActivityView() {
  const activity = useQuery({ queryKey: ['activity'], queryFn: () => api.activity() });
  return (
    <>
      <h2 className="text-lg font-semibold">Activity Log</h2>
      <p className="mb-4 text-sm text-slate-600">The latest 200 entries, newest first.</p>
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
