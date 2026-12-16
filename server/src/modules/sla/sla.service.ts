import { transaction, type Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';
import type { Priority } from '../../shared/domain.js';
import { recordActivity } from '../activity/activity.repository.js';
import type { EventQueue } from '../events/event-queue.js';
import {
  claimBreach,
  findUnrecordedBreaches,
  getResolutionMinutes,
  listPolicies,
  updatePolicy,
  type SlaPolicy,
} from './sla.repository.js';
import type { SlaPoliciesInput } from './sla.schemas.js';

/** The warning starts when this share of the allowed time has passed. */
const WARNING_SHARE = 0.75;

export interface Deadline {
  startedAt: string;
  warnAt: string;
  dueAt: string;
}

export type SlaService = ReturnType<typeof createSlaService>;

export function createSlaService({ db, now, events }: { db: Db; now: Clock; events: EventQueue }) {
  return {
    policies: (): SlaPolicy[] => listPolicies(db),

    /** Applies to deadlines calculated from now on; deadlines already given to requests do not move. */
    updatePolicies(input: SlaPoliciesInput): SlaPolicy[] {
      return transaction(db, () => {
        const at = toIso(now());
        updatePolicy(db, 'high', input.high, at);
        updatePolicy(db, 'medium', input.medium, at);
        updatePolicy(db, 'low', input.low, at);
        return listPolicies(db);
      });
    },

    /** Continuous elapsed time under the current policy: no business hours and no pauses. */
    deadline(priority: Priority, startedAt: string): Deadline {
      const start = Date.parse(startedAt);
      const allowed = getResolutionMinutes(db, priority) * 60_000;
      return { startedAt, warnAt: toIso(start + allowed * WARNING_SHARE), dueAt: toIso(start + allowed) };
    },

    /**
     * Records each newly passed deadline exactly once, however often this runs. The flag, the
     * activity entry and the event commit together. Returns how many were recorded.
     */
    recordBreaches(requestId?: number): number {
      const at = toIso(now());
      let recorded = 0;
      for (const breach of findUnrecordedBreaches(db, at, requestId)) {
        transaction(db, () => {
          if (!claimBreach(db, breach.requestId, at)) return;
          const details = { dueAt: breach.dueAt, priority: breach.priority };
          recordActivity(db, breach.requestId, 'sla_breached', details, at);
          events.publish('sla_breached', breach.requestId, at);
          recorded++;
        });
      }
      return recorded;
    },
  };
}
