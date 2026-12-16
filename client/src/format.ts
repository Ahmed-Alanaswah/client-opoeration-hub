import type { ClientRequest, Priority, Status } from './api';

export const STATUS_LABELS: Record<Status, string> = {
  new: 'New',
  in_progress: 'In Progress',
  waiting_for_customer: 'Waiting for Customer',
  completed: 'Completed',
};
export const STATUSES = Object.keys(STATUS_LABELS) as Status[];

export const PRIORITY_LABELS: Record<Priority, string> = { high: 'High', medium: 'Medium', low: 'Low' };
export const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];

/** Assumption A8 in docs/discovery.md: open requests older than this are flagged. */
const ATTENTION_AFTER_HOURS = 48;

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export const requestRef = (id: number) => `REQ-${String(id).padStart(4, '0')}`;

/** Days a request has been open, or null when it is recent or completed. */
export function overdueDays(request: ClientRequest): number | null {
  if (request.status === 'completed') return null;
  const hours = (Date.now() - Date.parse(request.createdAt)) / 3_600_000;
  return hours >= ATTENTION_AFTER_HOURS ? Math.floor(hours / 24) : null;
}
