import type { Db } from '../../db.js';

export type ActivityAction =
  | 'request_created'
  | 'request_updated'
  | 'status_changed'
  | 'priority_changed'
  | 'assignment_changed'
  | 'sla_breached'
  | 'alert_created'
  | 'automation_failed'
  | 'integration_delivered'
  | 'integration_failed';

export interface ActivityEntry {
  id: number;
  requestId: number;
  requestTitle: string;
  action: ActivityAction;
  details: Record<string, unknown>;
  createdAt: string;
}

/** Call inside the transaction that makes the change. */
export function recordActivity(
  db: Db,
  requestId: number,
  action: ActivityAction,
  details: Record<string, unknown>,
  at: string,
): void {
  db.prepare(
    'INSERT INTO activity_log (request_id, action, details, created_at) VALUES (?, ?, ?, ?)',
  ).run(requestId, action, JSON.stringify(details), at);
}

export function listActivity(db: Db, filters: { requestId?: number; limit: number }): ActivityEntry[] {
  const rows = db
    .prepare(
      `SELECT a.id, a.request_id AS requestId, r.title AS requestTitle, a.action, a.details,
              a.created_at AS createdAt
         FROM activity_log a JOIN requests r ON r.id = a.request_id
        WHERE (:requestId IS NULL OR a.request_id = :requestId)
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT :limit`,
    )
    .all({ requestId: filters.requestId ?? null, limit: filters.limit });
  return rows.map((row) => ({ ...row, details: JSON.parse(row.details as string) }) as ActivityEntry);
}
