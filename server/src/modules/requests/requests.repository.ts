import type { Db } from '../../db.js';
import type { Priority, Status } from '../../shared/domain.js';
import { SLA_STATUS_SQL, type SlaStatus } from '../sla/sla.repository.js';
import type { TeamMember } from '../team-members/team-members.repository.js';
import type { RequestFilters } from './requests.schemas.js';

export interface RequestSla {
  status: SlaStatus;
  startedAt: string;
  warnAt: string;
  dueAt: string;
  breachedAt: string | null;
}

export interface ClientRequest {
  id: number;
  customerName: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  contactEmail: string | null;
  contactPhone: string | null;
  assignee: TeamMember | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  /** Null for requests completed before SLA tracking existed. */
  sla: RequestSla | null;
}

/** What is stored. The SLA status is left out because it is derived from the current time. */
export type RequestRecord = Omit<ClientRequest, 'id' | 'sla'> & { sla: Omit<RequestSla, 'status'> | null };

const SELECT = `
  SELECT r.*, t.name AS assignee_name, t.role AS assignee_role, ${SLA_STATUS_SQL} AS sla_status
    FROM requests r LEFT JOIN team_members t ON t.id = r.assignee_id`;

function toRequest(row: Record<string, unknown>): ClientRequest {
  return {
    id: row.id as number,
    customerName: row.customer_name as string,
    title: row.title as string,
    description: row.description as string,
    priority: row.priority as Priority,
    status: row.status as Status,
    contactEmail: row.contact_email as string | null,
    contactPhone: row.contact_phone as string | null,
    assignee:
      row.assignee_id === null
        ? null
        : {
            id: row.assignee_id as number,
            name: row.assignee_name as string,
            role: row.assignee_role as string,
          },
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    completedAt: row.completed_at as string | null,
    sla:
      row.sla_status === null
        ? null
        : {
            status: row.sla_status as SlaStatus,
            startedAt: row.sla_started_at as string,
            warnAt: row.sla_warn_at as string,
            dueAt: row.sla_due_at as string,
            breachedAt: row.sla_breached_at as string | null,
          },
  };
}

export function listRequests(db: Db, filters: RequestFilters, now: string): ClientRequest[] {
  return db
    .prepare(
      `${SELECT}
        WHERE (:status IS NULL OR r.status = :status OR (:status = 'open' AND r.status <> 'completed'))
          AND (:priority IS NULL OR r.priority = :priority)
          AND (:sla IS NULL OR ${SLA_STATUS_SQL} = :sla)
          AND (:unassigned = 0 OR r.assignee_id IS NULL)
          AND (:assigneeId IS NULL OR r.assignee_id = :assigneeId)
        ORDER BY CASE r.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, r.created_at, r.id`,
    )
    .all({
      now,
      status: filters.status ?? null,
      priority: filters.priority ?? null,
      sla: filters.sla ?? null,
      unassigned: filters.assignee === 'unassigned' ? 1 : 0,
      assigneeId: typeof filters.assignee === 'number' ? filters.assignee : null,
    })
    .map(toRequest);
}

export function findRequest(db: Db, id: number, now: string): ClientRequest | undefined {
  const row = db.prepare(`${SELECT} WHERE r.id = :id`).get({ id, now });
  return row && toRequest(row);
}

const toParameters = (r: RequestRecord) => ({
  customerName: r.customerName,
  title: r.title,
  description: r.description,
  priority: r.priority,
  status: r.status,
  contactEmail: r.contactEmail,
  contactPhone: r.contactPhone,
  assigneeId: r.assignee?.id ?? null,
  updatedAt: r.updatedAt,
  completedAt: r.completedAt,
  slaStartedAt: r.sla?.startedAt ?? null,
  slaWarnAt: r.sla?.warnAt ?? null,
  slaDueAt: r.sla?.dueAt ?? null,
  slaBreachedAt: r.sla?.breachedAt ?? null,
});

export function insertRequest(db: Db, record: RequestRecord): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO requests (customer_name, title, description, priority, status, contact_email, contact_phone,
                             assignee_id, created_at, updated_at, completed_at,
                             sla_started_at, sla_warn_at, sla_due_at, sla_breached_at)
       VALUES (:customerName, :title, :description, :priority, :status, :contactEmail, :contactPhone,
               :assigneeId, :createdAt, :updatedAt, :completedAt,
               :slaStartedAt, :slaWarnAt, :slaDueAt, :slaBreachedAt)`,
    )
    .run({ ...toParameters(record), createdAt: record.createdAt });
  return Number(lastInsertRowid);
}

export function updateRequestRow(db: Db, id: number, record: RequestRecord): void {
  db.prepare(
    `UPDATE requests
        SET customer_name = :customerName, title = :title, description = :description, priority = :priority,
            status = :status, contact_email = :contactEmail, contact_phone = :contactPhone,
            assignee_id = :assigneeId, updated_at = :updatedAt, completed_at = :completedAt,
            sla_started_at = :slaStartedAt, sla_warn_at = :slaWarnAt, sla_due_at = :slaDueAt,
            sla_breached_at = :slaBreachedAt
      WHERE id = :id`,
  ).run({ ...toParameters(record), id });
}
