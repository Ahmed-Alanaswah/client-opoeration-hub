import { recordActivity } from './activity.js';
import { transaction, type Db } from './db.js';
import { invalid, notFound } from './errors.js';
import { enqueueStatusChanged } from './integrations.js';
import type { ClientRequest, Priority, Status, TeamMember } from './types.js';
import type { CreateRequestInput, UpdateRequestInput } from './validation.js';

const SELECT = `
  SELECT r.*, t.name AS assignee_name, t.role AS assignee_role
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
  };
}

export function listTeamMembers(db: Db): TeamMember[] {
  return db
    .prepare('SELECT id, name, role FROM team_members ORDER BY name')
    .all() as unknown as TeamMember[];
}

function findAssignee(db: Db, id: number | null): TeamMember | null {
  if (id === null) return null;
  const member = db.prepare('SELECT id, name, role FROM team_members WHERE id = ?').get(id);
  if (!member) throw invalid([{ field: 'assigneeId', message: `Team member ${id} does not exist` }]);
  return member as unknown as TeamMember;
}

function requireContact(email: string | null, phone: string | null): void {
  if (!email && !phone) {
    throw invalid([{ field: 'contactEmail', message: 'Provide an email address or a phone number' }]);
  }
}

export function listRequests(db: Db, filters: { status?: Status; priority?: Priority }): ClientRequest[] {
  return db
    .prepare(
      `${SELECT}
        WHERE (:status IS NULL OR r.status = :status) AND (:priority IS NULL OR r.priority = :priority)
        ORDER BY CASE r.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, r.created_at, r.id`,
    )
    .all({ status: filters.status ?? null, priority: filters.priority ?? null })
    .map(toRequest);
}

export function getRequest(db: Db, id: number): ClientRequest {
  const row = db.prepare(`${SELECT} WHERE r.id = ?`).get(id);
  if (!row) throw notFound(`Request ${id}`);
  return toRequest(row);
}

export function createRequest(
  db: Db,
  input: CreateRequestInput,
  at = new Date().toISOString(),
): ClientRequest {
  return transaction(db, () => {
    const { customerName, title, description, priority } = input;
    const email = input.contactEmail ?? null;
    const phone = input.contactPhone ?? null;
    requireContact(email, phone);
    const assignee = findAssignee(db, input.assigneeId ?? null);

    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO requests (customer_name, title, description, priority, status,
                               contact_email, contact_phone, assignee_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?)`,
      )
      .run(customerName, title, description, priority, email, phone, assignee?.id ?? null, at, at);
    const id = Number(lastInsertRowid);
    const details = { customerName, priority, assignee: assignee?.name ?? null };
    recordActivity(db, id, 'request_created', details, at);
    return getRequest(db, id);
  });
}

const DETAIL_FIELDS = ['customerName', 'title', 'description', 'contactEmail', 'contactPhone'] as const;

/**
 * Applies a partial update. The change, its audit entries and (for a real status change) the
 * pending integration event commit together. Returns the event id so the caller can attempt
 * delivery after the commit. Values equal to the stored ones are ignored.
 */
export function updateRequest(
  db: Db,
  id: number,
  patch: UpdateRequestInput,
): { request: ClientRequest; integrationEventId: number | null } {
  return transaction(db, () => {
    const before = getRequest(db, id);
    const { assigneeId, ...fields } = patch;
    const assignee = assigneeId === undefined ? before.assignee : findAssignee(db, assigneeId);
    const after: ClientRequest = { ...before, ...fields, assignee };
    requireContact(after.contactEmail, after.contactPhone);

    const changes = DETAIL_FIELDS.filter((field) => before[field] !== after[field]).map((field) => ({
      field,
      from: before[field],
      to: after[field],
    }));
    const statusChanged = before.status !== after.status;
    const priorityChanged = before.priority !== after.priority;
    const assigneeChanged = before.assignee?.id !== after.assignee?.id;
    if (!changes.length && !statusChanged && !priorityChanged && !assigneeChanged) {
      return { request: before, integrationEventId: null };
    }

    const at = new Date().toISOString();
    db.prepare(
      `UPDATE requests
          SET customer_name = ?, title = ?, description = ?, priority = ?, status = ?,
              contact_email = ?, contact_phone = ?, assignee_id = ?, updated_at = ?
        WHERE id = ?`,
    ).run(
      after.customerName,
      after.title,
      after.description,
      after.priority,
      after.status,
      after.contactEmail,
      after.contactPhone,
      after.assignee?.id ?? null,
      at,
      id,
    );

    if (changes.length) recordActivity(db, id, 'request_updated', { changes }, at);
    if (priorityChanged) {
      recordActivity(db, id, 'priority_changed', { from: before.priority, to: after.priority }, at);
    }
    if (assigneeChanged) {
      const details = { from: before.assignee?.name ?? null, to: after.assignee?.name ?? null };
      recordActivity(db, id, 'assignment_changed', details, at);
    }
    let integrationEventId: number | null = null;
    if (statusChanged) {
      recordActivity(db, id, 'status_changed', { from: before.status, to: after.status }, at);
      integrationEventId = enqueueStatusChanged(db, after, before.status, at);
    }
    return { request: getRequest(db, id), integrationEventId };
  });
}
