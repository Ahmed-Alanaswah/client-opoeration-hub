import { randomUUID } from 'node:crypto';
import { recordActivity } from './activity.js';
import { transaction, type Db } from './db.js';
import type { ClientRequest, IntegrationEvent, IntegrationStatus, Status } from './types.js';

export interface WebhookOptions {
  url: string;
  timeoutMs: number;
}

const SELECT = `
  SELECT e.id, e.event_id AS eventId, e.request_id AS requestId, r.title AS requestTitle,
         e.event_type AS eventType, e.payload, e.status, e.attempts, e.created_at AS createdAt,
         e.last_attempt_at AS lastAttemptAt, e.response_status AS responseStatus,
         e.last_error AS lastError
    FROM integration_events e JOIN requests r ON r.id = e.request_id`;

const toEvent = (row: Record<string, unknown>) =>
  ({ ...row, payload: JSON.parse(row.payload as string) }) as unknown as IntegrationEvent;

export function listIntegrationEvents(
  db: Db,
  filters: { status?: IntegrationStatus; limit: number },
): IntegrationEvent[] {
  return db
    .prepare(`${SELECT} WHERE (:status IS NULL OR e.status = :status) ORDER BY e.id DESC LIMIT :limit`)
    .all({ status: filters.status ?? null, limit: filters.limit })
    .map(toEvent);
}

function getIntegrationEvent(db: Db, id: number): IntegrationEvent {
  const row = db.prepare(`${SELECT} WHERE e.id = ?`).get(id);
  if (!row) throw new Error(`Integration event ${id} does not exist`);
  return toEvent(row);
}

export function countPendingEvents(db: Db): number {
  const row = db.prepare(`SELECT COUNT(*) AS n FROM integration_events WHERE status = 'pending'`).get();
  return Number(row?.n);
}

/** Must run inside the transaction that changes the status, so neither can exist without the other. */
export function enqueueStatusChanged(
  db: Db,
  request: ClientRequest,
  previousStatus: Status,
  at: string,
): number {
  const eventId = randomUUID();
  const eventType = 'request.status_changed';
  const payload = {
    eventId,
    eventType,
    occurredAt: at,
    request: {
      id: request.id,
      title: request.title,
      customerName: request.customerName,
      priority: request.priority,
      previousStatus,
      status: request.status,
      assignee: request.assignee?.name ?? null,
    },
  };
  const result = db
    .prepare(
      `INSERT INTO integration_events (event_id, request_id, event_type, payload, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(eventId, request.id, eventType, JSON.stringify(payload), at);
  return Number(result.lastInsertRowid);
}

interface Outcome {
  responseStatus: number | null;
  error: string | null;
}

async function send(event: IntegrationEvent, { url, timeoutMs }: WebhookOptions): Promise<Outcome> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(event.payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    void response.body?.cancel().catch(() => {});
    return {
      responseStatus: response.status,
      error: response.ok ? null : `Endpoint responded with HTTP ${response.status}`,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      return { responseStatus: null, error: `No response within ${timeoutMs} ms` };
    }
    // fetch reports "fetch failed" and keeps the useful reason in `cause`.
    const cause = err instanceof Error ? (err.cause as { code?: string; message?: string }) : undefined;
    const reason = cause?.code || cause?.message || String(err);
    return { responseStatus: null, error: `Could not reach endpoint (${reason})` };
  }
}

export interface DeliveryResult {
  eventId: string | null;
  status: IntegrationStatus;
  error: string | null;
}

/**
 * Makes one delivery attempt for an already committed event and records the outcome.
 * Never throws: the request update is already saved, so no fault here may surface as
 * a failed update. If recording fails, the event truthfully remains `pending`.
 */
export async function deliver(db: Db, id: number, options: WebhookOptions): Promise<DeliveryResult> {
  let eventId: string | null = null;
  try {
    const event = getIntegrationEvent(db, id);
    eventId = event.eventId;
    const attemptedAt = new Date().toISOString();
    const { responseStatus, error } = await send(event, options);
    const status = error ? 'failed' : 'delivered';

    transaction(db, () => {
      db.prepare(
        `UPDATE integration_events
            SET status = ?, attempts = attempts + 1, last_attempt_at = ?, response_status = ?, last_error = ?
          WHERE id = ?`,
      ).run(status, attemptedAt, responseStatus, error, id);
      recordActivity(
        db,
        event.requestId,
        error ? 'integration_failed' : 'integration_delivered',
        { eventId, attempt: event.attempts + 1, responseStatus, ...(error && { error }) },
        new Date().toISOString(),
      );
    });
    if (error) console.warn(`[integration] event ${eventId} failed: ${error}`);
    return { eventId, status, error };
  } catch (err) {
    console.error(`[integration] could not record the outcome of event ${id}`, err);
    return { eventId, status: 'pending', error: 'The delivery outcome could not be recorded' };
  }
}
