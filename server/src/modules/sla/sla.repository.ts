import type { Db } from '../../db.js';
import type { Priority } from '../../shared/domain.js';

export const SLA_STATUSES = ['on_track', 'due_soon', 'breached', 'met', 'missed'] as const;
export type SlaStatus = (typeof SLA_STATUSES)[number];

/**
 * The single definition of SLA status, shared by cards, filters and the dashboard so they cannot
 * disagree. Expects the alias `r` for requests and a `:now` parameter. It is NULL without a deadline.
 */
export const SLA_STATUS_SQL = `CASE
    WHEN r.sla_due_at IS NULL THEN NULL
    WHEN r.completed_at IS NOT NULL THEN CASE WHEN r.completed_at <= r.sla_due_at THEN 'met' ELSE 'missed' END
    WHEN :now > r.sla_due_at THEN 'breached'
    WHEN :now >= r.sla_warn_at THEN 'due_soon'
    ELSE 'on_track'
  END`;

export interface SlaPolicy {
  priority: Priority;
  resolutionMinutes: number;
  updatedAt: string;
}

export function listPolicies(db: Db): SlaPolicy[] {
  return db
    .prepare(
      `SELECT priority, resolution_minutes AS resolutionMinutes, updated_at AS updatedAt FROM sla_policies
        ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END`,
    )
    .all() as unknown as SlaPolicy[];
}

export function getResolutionMinutes(db: Db, priority: Priority): number {
  const row = db.prepare('SELECT resolution_minutes AS minutes FROM sla_policies WHERE priority = ?').get(priority);
  if (!row) throw new Error(`No SLA policy exists for priority "${priority}"`);
  return Number(row.minutes);
}

export function updatePolicy(db: Db, priority: Priority, minutes: number, at: string): void {
  db.prepare(
    `UPDATE sla_policies SET resolution_minutes = :minutes, updated_at = :at
      WHERE priority = :priority AND resolution_minutes <> :minutes`,
  ).run({ priority, minutes, at });
}

export interface UnrecordedBreach {
  requestId: number;
  priority: Priority;
  dueAt: string;
}

/** Deadlines that passed while the request was open, including ones it was completed after. */
export function findUnrecordedBreaches(db: Db, now: string, requestId?: number): UnrecordedBreach[] {
  return db
    .prepare(
      `SELECT id AS requestId, priority, sla_due_at AS dueAt FROM requests
        WHERE sla_breached_at IS NULL AND sla_due_at < :now
          AND (completed_at IS NULL OR completed_at > sla_due_at)
          AND (:requestId IS NULL OR id = :requestId)
        ORDER BY sla_due_at, id`,
    )
    .all({ now, requestId: requestId ?? null }) as unknown as UnrecordedBreach[];
}

/** Returns false when the breach was already recorded, which is what keeps it from repeating. */
export function claimBreach(db: Db, requestId: number, at: string): boolean {
  const result = db
    .prepare('UPDATE requests SET sla_breached_at = ? WHERE id = ? AND sla_breached_at IS NULL')
    .run(at, requestId);
  return Number(result.changes) === 1;
}
