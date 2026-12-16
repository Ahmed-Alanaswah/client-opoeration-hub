import type { Db } from '../../db.js';
import { listWorkloads, type MemberWorkload } from './team-members.repository.js';

/** Everything needed to explain the choice later; stored in the activity log. */
export interface AssignmentDecision {
  strategy: 'lowest_active_workload';
  memberId: number;
  activeRequests: number;
  /** True when several members shared the lowest workload and the lowest id decided. */
  tieBroken: boolean;
  candidates: MemberWorkload[];
}

/**
 * Picks the member with the fewest active requests, then the lowest id. Every registered member is
 * eligible. Returns null when there are none.
 */
export function chooseAssignee(db: Db): AssignmentDecision | null {
  const candidates = listWorkloads(db);
  const [selected, runnerUp] = candidates;
  if (!selected) return null;
  return {
    strategy: 'lowest_active_workload',
    memberId: selected.id,
    activeRequests: selected.activeRequests,
    tieBroken: runnerUp?.activeRequests === selected.activeRequests,
    candidates,
  };
}
