import type { Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';

export const EVENT_TYPES = ['request_created', 'request_status_changed', 'sla_breached'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface DomainEvent {
  id: number;
  type: EventType;
  requestId: number;
}

export type EventQueue = ReturnType<typeof createEventQueue>;

/**
 * Lets requests and SLA tracking announce facts without depending on who reacts to them. Events are
 * stored with the change that caused them, so a crash before dispatch delays a reaction instead of
 * losing it.
 */
export function createEventQueue(db: Db, now: Clock) {
  let handle: (event: DomainEvent) => void = () => {};

  return {
    /** The handler runs synchronously and must tolerate seeing an event again after a crash. */
    onEvent(handler: (event: DomainEvent) => void): void {
      handle = handler;
    },

    /** Call inside the transaction that makes the change. */
    publish(type: EventType, requestId: number, at: string): void {
      db.prepare('INSERT INTO domain_events (type, request_id, created_at) VALUES (?, ?, ?)').run(type, requestId, at);
    },

    /**
     * Handles every waiting event, oldest first. Never throws: the change behind each event is
     * already saved. An event whose handler fails stays in the queue for the next worker cycle.
     */
    dispatchPending(): void {
      try {
        const events = db
          .prepare(
            `SELECT id, type, request_id AS requestId FROM domain_events
              WHERE processed_at IS NULL ORDER BY id LIMIT 500`,
          )
          .all() as unknown as DomainEvent[];
        for (const event of events) {
          try {
            handle(event);
            db.prepare('UPDATE domain_events SET processed_at = ? WHERE id = ?').run(toIso(now()), event.id);
          } catch (err) {
            console.error(`[events] event ${event.id} (${event.type}) will be handled again later`, err);
          }
        }
      } catch (err) {
        console.error('[events] could not read pending events', err);
      }
    },
  };
}
