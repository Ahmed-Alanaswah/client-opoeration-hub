import type { Db } from '../../db.js';
import type { Priority, Status } from '../../shared/domain.js';
import { listRecentAlerts, type Alert } from '../automations/automations.repository.js';
import { SLA_STATUS_SQL, type SlaStatus } from '../sla/sla.repository.js';
import { listWorkloads, type MemberWorkload } from '../team-members/team-members.repository.js';

const RECENT_ALERTS = 8;

export interface DashboardMetrics {
  requests: {
    total: number;
    open: number;
    completed: number;
    unassigned: number;
    byStatus: Record<Status, number>;
    byPriority: Record<Priority, number>;
    /** Null until a request has been completed. */
    averageResolutionSeconds: number | null;
  };
  sla: Record<SlaStatus, number>;
  integrations: { failed: number; retryScheduled: number; finalFailure: number };
  workload: MemberWorkload[];
  alerts: Alert[];
}

/**
 * A read model over several modules' tables. Everything is counted by SQLite in one pass per table,
 * and each count matches the list shown by the filter it links to. docs/architecture.md defines
 * every metric.
 */
export function readDashboard(db: Db, now: string): DashboardMetrics {
  const r = db
    .prepare(
      `SELECT COUNT(*) AS total,
              COUNT(*) FILTER (WHERE status <> 'completed') AS open,
              COUNT(*) FILTER (WHERE status <> 'completed' AND assignee_id IS NULL) AS unassigned,
              COUNT(*) FILTER (WHERE status = 'new') AS new,
              COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
              COUNT(*) FILTER (WHERE status = 'waiting_for_customer') AS waiting_for_customer,
              COUNT(*) FILTER (WHERE status = 'completed') AS completed,
              COUNT(*) FILTER (WHERE priority = 'high') AS high,
              COUNT(*) FILTER (WHERE priority = 'medium') AS medium,
              COUNT(*) FILTER (WHERE priority = 'low') AS low,
              COUNT(*) FILTER (WHERE sla = 'on_track') AS on_track,
              COUNT(*) FILTER (WHERE sla = 'due_soon') AS due_soon,
              COUNT(*) FILTER (WHERE sla = 'breached') AS breached,
              COUNT(*) FILTER (WHERE sla = 'met') AS met,
              COUNT(*) FILTER (WHERE sla = 'missed') AS missed,
              ROUND(AVG((julianday(completed_at) - julianday(created_at)) * 86400)) AS resolution
         FROM (SELECT r.*, ${SLA_STATUS_SQL} AS sla FROM requests r)`,
    )
    .get({ now }) as Record<string, number> & { resolution: number | null };

  const i = db
    .prepare(
      `SELECT COUNT(*) AS failed, COUNT(next_attempt_at) AS retryScheduled
         FROM integration_events WHERE status = 'failed'`,
    )
    .get() as { failed: number; retryScheduled: number };

  return {
    requests: {
      total: r.total!,
      open: r.open!,
      completed: r.completed!,
      unassigned: r.unassigned!,
      byStatus: {
        new: r.new!,
        in_progress: r.in_progress!,
        waiting_for_customer: r.waiting_for_customer!,
        completed: r.completed!,
      },
      byPriority: { high: r.high!, medium: r.medium!, low: r.low! },
      averageResolutionSeconds: r.resolution,
    },
    sla: {
      on_track: r.on_track!,
      due_soon: r.due_soon!,
      breached: r.breached!,
      met: r.met!,
      missed: r.missed!,
    },
    integrations: {
      failed: i.failed,
      retryScheduled: i.retryScheduled,
      finalFailure: i.failed - i.retryScheduled,
    },
    workload: listWorkloads(db),
    alerts: listRecentAlerts(db, RECENT_ALERTS),
  };
}
