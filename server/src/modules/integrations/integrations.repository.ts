import type { Db } from '../../db.js';
import type { IntegrationFilters, IntegrationStatus } from './integrations.schemas.js';

export interface IntegrationEvent {
  id: number;
  eventId: string;
  requestId: number;
  requestTitle: string;
  eventType: string;
  payload: Record<string, unknown>;
  status: IntegrationStatus;
  attempts: number;
  createdAt: string;
  lastAttemptAt: string | null;
  responseStatus: number | null;
  lastError: string | null;
  /** When the next automatic attempt is due. A failed event without one is in its final state. */
  nextAttemptAt: string | null;
}

export type AttemptSource = 'initial' | 'automatic' | 'manual';

export interface DeliveryAttempt {
  attempt: number;
  source: AttemptSource;
  outcome: 'in_progress' | 'delivered' | 'failed' | 'abandoned';
  startedAt: string;
  finishedAt: string | null;
  responseStatus: number | null;
  error: string | null;
}

const SELECT = `
  SELECT e.id, e.event_id AS eventId, e.request_id AS requestId, r.title AS requestTitle,
         e.event_type AS eventType, e.payload, e.status, e.attempts, e.created_at AS createdAt,
         e.last_attempt_at AS lastAttemptAt, e.response_status AS responseStatus,
         e.last_error AS lastError, e.next_attempt_at AS nextAttemptAt
    FROM integration_events e JOIN requests r ON r.id = e.request_id`;

const toEvent = (row: Record<string, unknown>) =>
  ({ ...row, payload: JSON.parse(row.payload as string) }) as unknown as IntegrationEvent;

export function listIntegrationEvents(db: Db, filters: IntegrationFilters): IntegrationEvent[] {
  return db
    .prepare(`${SELECT} WHERE (:status IS NULL OR e.status = :status) ORDER BY e.id DESC LIMIT :limit`)
    .all({ status: filters.status ?? null, limit: filters.limit })
    .map(toEvent);
}

export function findIntegrationEvent(db: Db, id: number): IntegrationEvent | undefined {
  const row = db.prepare(`${SELECT} WHERE e.id = ?`).get(id);
  return row && toEvent(row);
}

export function insertIntegrationEvent(
  db: Db,
  event: Pick<IntegrationEvent, 'eventId' | 'requestId' | 'eventType' | 'payload' | 'createdAt'>,
): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO integration_events (event_id, request_id, event_type, payload, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(event.eventId, event.requestId, event.eventType, JSON.stringify(event.payload), event.createdAt);
  return Number(lastInsertRowid);
}

/**
 * Events the worker should act on: scheduled retries that are due, and pending ones nobody is
 * working on because the process stopped before or during an attempt.
 */
export function findDueEvents(db: Db, now: string, limit: number): IntegrationEvent[] {
  return db
    .prepare(
      `${SELECT}
        WHERE (e.status = 'failed' AND e.next_attempt_at <= :now)
           OR (e.status = 'pending' AND (e.claim_expires_at IS NULL OR e.claim_expires_at <= :now))
        ORDER BY e.id LIMIT :limit`,
    )
    .all({ now, limit })
    .map(toEvent);
}

/**
 * Reserves the event for one attempt and returns that attempt's number, or null when it was already
 * delivered or someone else holds it. A single conditional UPDATE decides, so two callers cannot
 * both succeed. The attempt is counted before sending, so crashes cannot cause endless retries.
 */
export function claimEvent(
  db: Db,
  id: number,
  source: AttemptSource,
  startedAt: string,
  claimExpiresAt: string,
  maxAttempts: number,
): number | null {
  const row = db
    .prepare(
      `UPDATE integration_events
          SET status = 'pending', attempts = attempts + 1, last_attempt_at = :startedAt,
              next_attempt_at = NULL, claim_expires_at = :claimExpiresAt
        WHERE id = :id AND status <> 'delivered'
          AND (claim_expires_at IS NULL OR claim_expires_at <= :startedAt)
          AND (:source = 'manual' OR attempts < :maxAttempts)
          AND (:source <> 'initial' OR (status = 'pending' AND attempts = 0))
          AND (:source <> 'automatic' OR status = 'pending' OR next_attempt_at <= :startedAt)
        RETURNING attempts`,
    )
    .get({ id, startedAt, claimExpiresAt, source, maxAttempts });
  if (!row) return null;
  abandonOpenAttempts(db, id, startedAt);
  db.prepare(
    `INSERT INTO integration_attempts (integration_event_id, attempt, source, outcome, started_at)
     VALUES (?, ?, ?, 'in_progress', ?)`,
  ).run(id, row.attempts!, source, startedAt);
  return Number(row.attempts);
}

/** A lowered attempt limit can invalidate retries that were already scheduled. */
export function clearExhaustedRetries(db: Db, maxAttempts: number): void {
  db.prepare(
    `UPDATE integration_events SET next_attempt_at = NULL
      WHERE status = 'failed' AND next_attempt_at IS NOT NULL AND attempts >= ?`,
  ).run(maxAttempts);
}

/** An attempt still open when its claim has expired belongs to a process that stopped. */
export function abandonOpenAttempts(db: Db, id: number, at: string): void {
  db.prepare(
    `UPDATE integration_attempts SET outcome = 'abandoned', finished_at = ?
      WHERE integration_event_id = ? AND outcome = 'in_progress'`,
  ).run(at, id);
}

export interface AttemptOutcome {
  responseStatus: number | null;
  error: string | null;
}

/**
 * Stores the result and releases the claim. Returns false if a newer attempt has taken over, in
 * which case that one decides the event's status.
 */
export function finishAttempt(
  db: Db,
  id: number,
  attempt: number,
  { responseStatus, error }: AttemptOutcome,
  finishedAt: string,
  nextAttemptAt: string | null,
): boolean {
  const outcome = error ? 'failed' : 'delivered';
  const { changes } = db
    .prepare(
      `UPDATE integration_events
          SET status = ?, response_status = ?, last_error = ?, next_attempt_at = ?, claim_expires_at = NULL
        WHERE id = ? AND attempts = ? AND status = 'pending'`,
    )
    .run(outcome, responseStatus, error, nextAttemptAt, id, attempt);
  if (Number(changes) !== 1) return false;
  db.prepare(
    `UPDATE integration_attempts SET outcome = ?, finished_at = ?, response_status = ?, error = ?
      WHERE integration_event_id = ? AND attempt = ?`,
  ).run(outcome, finishedAt, responseStatus, error, id, attempt);
  return true;
}

/** Ends an interrupted event that has no automatic attempts left. Returns false if it was claimed. */
export function failInterrupted(db: Db, id: number, error: string, at: string): boolean {
  const { changes } = db
    .prepare(
      `UPDATE integration_events
          SET status = 'failed', response_status = NULL, last_error = ?, claim_expires_at = NULL
        WHERE id = ? AND status = 'pending' AND (claim_expires_at IS NULL OR claim_expires_at <= ?)`,
    )
    .run(error, id, at);
  if (Number(changes) !== 1) return false;
  abandonOpenAttempts(db, id, at);
  return true;
}

export function listAttempts(db: Db, id: number): DeliveryAttempt[] {
  return db
    .prepare(
      `SELECT attempt, source, outcome, started_at AS startedAt, finished_at AS finishedAt,
              response_status AS responseStatus, error
         FROM integration_attempts WHERE integration_event_id = ? ORDER BY attempt`,
    )
    .all(id) as unknown as DeliveryAttempt[];
}
