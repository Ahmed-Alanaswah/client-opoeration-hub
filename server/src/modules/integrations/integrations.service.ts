import { randomUUID } from 'node:crypto';
import { transaction, type Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';
import type { Priority, Status } from '../../shared/domain.js';
import { conflict, notFound } from '../../shared/errors.js';
import { recordActivity } from '../activity/activity.repository.js';
import {
  claimEvent,
  clearExhaustedRetries,
  failInterrupted,
  findDueEvents,
  findIntegrationEvent,
  finishAttempt,
  insertIntegrationEvent,
  listAttempts,
  listIntegrationEvents,
  type AttemptSource,
  type DeliveryAttempt,
  type IntegrationEvent,
} from './integrations.repository.js';
import type { IntegrationFilters, IntegrationStatus } from './integrations.schemas.js';
import { sendWebhook, type WebhookOptions } from './webhook-client.js';

export interface RetryPolicy {
  /** Automatic attempts in total, including the first one. 1 turns automatic retries off. */
  maxAttempts: number;
  /** Wait before the second attempt. Each later wait is twice the previous one. */
  baseDelayMs: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = { maxAttempts: 3, baseDelayMs: 30_000 };

const MAX_DELAY_MS = 3_600_000;
/** How long past its own time limit an attempt may go before it is considered abandoned. */
const CLAIM_MARGIN_MS = 30_000;
const DELIVERIES_PER_CYCLE = 10;
const INTERRUPTED = 'The server stopped before the outcome was recorded';

export interface DeliveryResult {
  eventId: string | null;
  status: IntegrationStatus;
  error: string | null;
}

/** The part of a request that the external system is told about. */
export interface NotifiableRequest {
  id: number;
  title: string;
  customerName: string;
  priority: Priority;
  status: Status;
  assignee: { name: string } | null;
}

/** An event with the limit it is subject to, so a client can show progress and final failure. */
export type IntegrationEventView = IntegrationEvent & { maxAttempts: number; finalFailure: boolean };

export type IntegrationService = ReturnType<typeof createIntegrationService>;

export function createIntegrationService({
  db,
  now,
  webhook,
  retry: policy = DEFAULT_RETRY_POLICY,
}: {
  db: Db;
  now: Clock;
  webhook: WebhookOptions;
  retry?: RetryPolicy;
}) {
  const view = (event: IntegrationEvent): IntegrationEventView => ({
    ...event,
    maxAttempts: policy.maxAttempts,
    finalFailure: event.status === 'failed' && event.nextAttemptAt === null,
  });

  function get(id: number): IntegrationEvent {
    const event = findIntegrationEvent(db, id);
    if (!event) throw notFound(`Integration event ${id}`);
    return event;
  }

  /** Null when the automatic attempts are used up. */
  function nextAttemptTime(attempt: number, finishedAt: Date): string | null {
    if (attempt >= policy.maxAttempts) return null;
    return toIso(finishedAt.getTime() + Math.min(policy.baseDelayMs * 2 ** (attempt - 1), MAX_DELAY_MS));
  }

  /**
   * Makes one delivery attempt for an already committed event: claim it, send it outside any
   * transaction, then record the outcome. Never throws, because the request update is already saved
   * and no fault here may surface as a failed update. If recording fails, the event truthfully
   * remains `pending` until its claim expires and the worker recovers it.
   */
  async function deliver(id: number, source: AttemptSource): Promise<DeliveryResult> {
    let eventId: string | null = null;
    try {
      const event = get(id);
      eventId = event.eventId;
      const startedAt = now();
      const claimExpiresAt = toIso(startedAt.getTime() + webhook.timeoutMs + CLAIM_MARGIN_MS);
      const attempt = transaction(db, () =>
        claimEvent(db, id, source, toIso(startedAt), claimExpiresAt, policy.maxAttempts),
      );
      if (attempt === null) return { eventId, status: get(id).status, error: null };

      const outcome = await sendWebhook(event.payload, webhook);
      const { responseStatus, error } = outcome;

      const finishedAt = now();
      const nextAttemptAt = error ? nextAttemptTime(attempt, finishedAt) : null;
      const recorded = transaction(db, () => {
        if (!finishAttempt(db, id, attempt, outcome, toIso(finishedAt), nextAttemptAt)) return false;
        const details = { eventId, attempt, source, responseStatus, ...(error && { error, nextAttemptAt }) };
        const action = error ? 'integration_failed' : 'integration_delivered';
        recordActivity(db, event.requestId, action, details, toIso(finishedAt));
        return true;
      });
      if (!recorded) {
        console.warn(`[integration] event ${eventId}: attempt ${attempt} finished after a newer one started`);
        return { eventId, status: get(id).status, error: null };
      }
      if (error) console.warn(`[integration] event ${eventId} attempt ${attempt} failed: ${error}`);
      return { eventId, status: error ? 'failed' : 'delivered', error };
    } catch (err) {
      console.error(`[integration] could not record the outcome of event ${id}`, err);
      return { eventId, status: 'pending', error: 'The delivery outcome could not be recorded' };
    }
  }

  return {
    deliver,

    list: (filters: IntegrationFilters) => listIntegrationEvents(db, filters).map(view),

    attempts(id: number): DeliveryAttempt[] {
      get(id);
      return listAttempts(db, id);
    },

    /** Call inside the transaction that changes the status, so neither can exist without the other. */
    enqueueStatusChanged(request: NotifiableRequest, previousStatus: Status, at: string): number {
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
      return insertIntegrationEvent(db, { eventId, requestId: request.id, eventType, payload, createdAt: at });
    },

    /**
     * A person's retry, allowed even after the final failure. It sends the stored payload with its
     * original event id, and counts as an attempt like any other.
     */
    async retry(id: number): Promise<IntegrationEventView> {
      const before = get(id);
      if (before.status === 'delivered') {
        throw conflict('ALREADY_DELIVERED', 'The notification was already delivered');
      }
      await deliver(id, 'manual');
      const after = get(id);
      if (after.attempts === before.attempts) {
        throw conflict('DELIVERY_IN_PROGRESS', 'Another delivery attempt is in progress');
      }
      return view(after);
    },

    /** One worker cycle: sends due retries and recovers work interrupted by a crash. */
    async processDue(): Promise<void> {
      clearExhaustedRetries(db, policy.maxAttempts);
      const at = toIso(now());
      await Promise.all(
        findDueEvents(db, at, DELIVERIES_PER_CYCLE).map(async (event) => {
          if (event.attempts < policy.maxAttempts) return void (await deliver(event.id, 'automatic'));
          transaction(db, () => {
            if (!failInterrupted(db, event.id, INTERRUPTED, at)) return;
            const details = { eventId: event.eventId, attempt: event.attempts, error: INTERRUPTED, nextAttemptAt: null };
            recordActivity(db, event.requestId, 'integration_failed', details, at);
          });
        }),
      );
    },
  };
}
