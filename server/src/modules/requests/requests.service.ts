import { transaction, type Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';
import { conflict, invalid, notFound } from '../../shared/errors.js';
import { recordActivity } from '../activity/activity.repository.js';
import type { EventQueue } from '../events/event-queue.js';
import type { DeliveryResult, IntegrationService } from '../integrations/integrations.service.js';
import type { SlaService } from '../sla/sla.service.js';
import { chooseAssignee, type AssignmentDecision } from '../team-members/smart-assignment.js';
import { findTeamMember, type TeamMember } from '../team-members/team-members.repository.js';
import {
  findRequest,
  insertRequest,
  listRequests,
  updateRequestRow,
  type ClientRequest,
  type RequestRecord,
} from './requests.repository.js';
import type { CreateRequestInput, RequestFilters, UpdateRequestInput } from './requests.schemas.js';

/** Who or what made a change. Stored with assignment and priority entries in the activity log. */
export type ChangeOrigin =
  | { source: 'manual' }
  | { source: 'smart_assign' }
  | { source: 'automation'; ruleId: number; ruleName: string };

const SKIP_MESSAGES = {
  already_assigned: 'The request already has an assignee',
  already_high: 'The request already has high priority',
  request_completed: 'The request is completed',
  no_eligible_members: 'There are no team members to assign',
};

/** Why an optional action left the request as it was. */
export type SkipReason = keyof typeof SKIP_MESSAGES;
export type ActionResult = { applied: true } | { applied: false; reason: SkipReason };

const DETAIL_FIELDS = ['customerName', 'title', 'description', 'contactEmail', 'contactPhone'] as const;

export type RequestService = ReturnType<typeof createRequestService>;

export function createRequestService({
  db,
  now,
  events,
  sla,
  integrations,
}: {
  db: Db;
  now: Clock;
  events: EventQueue;
  sla: SlaService;
  integrations: IntegrationService;
}) {
  function get(id: number): ClientRequest {
    const request = findRequest(db, id, toIso(now()));
    if (!request) throw notFound(`Request ${id}`);
    return request;
  }

  function resolveAssignee(id: number | null): TeamMember | null {
    if (id === null) return null;
    const member = findTeamMember(db, id);
    if (!member) throw invalid([{ field: 'assigneeId', message: `Team member ${id} does not exist` }]);
    return member;
  }

  function requireContact(email: string | null, phone: string | null): void {
    if (!email && !phone) {
      throw invalid([{ field: 'contactEmail', message: 'Provide an email address or a phone number' }]);
    }
  }

  /**
   * Completing freezes the SLA outcome and reopening starts a new clock. While a request is open, a
   * new priority recalculates the deadline from the original start; a recorded breach is forgotten
   * only if the new deadline is still ahead, so one missed deadline is never recorded twice.
   */
  function nextSla(before: ClientRequest, after: ClientRequest, at: string): RequestRecord['sla'] {
    if (after.status === 'completed') return before.sla;
    if (before.status === 'completed') return { ...sla.deadline(after.priority, at), breachedAt: null };
    if (before.priority === after.priority) return before.sla;
    const deadline = sla.deadline(after.priority, before.sla?.startedAt ?? before.createdAt);
    return { ...deadline, breachedAt: deadline.dueAt >= at ? null : (before.sla?.breachedAt ?? null) };
  }

  /**
   * The only code that modifies an existing request, whoever asks for it. The change, its audit
   * entries, the automation event and (for a real status change) the pending notification commit
   * together. Values equal to the stored ones are ignored. Returns the notification to deliver.
   */
  function applyChanges(
    id: number,
    patch: UpdateRequestInput,
    origin: ChangeOrigin,
    decision?: AssignmentDecision,
  ): number | null {
    return transaction(db, () => {
      const before = get(id);
      const { assigneeId, ...fields } = patch;
      const assignee = assigneeId === undefined ? before.assignee : resolveAssignee(assigneeId);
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
      if (!changes.length && !statusChanged && !priorityChanged && !assigneeChanged) return null;

      const at = toIso(now());
      const completedAt = !statusChanged ? before.completedAt : after.status === 'completed' ? at : null;
      updateRequestRow(db, id, { ...after, updatedAt: at, completedAt, sla: nextSla(before, after, at) });

      if (changes.length) recordActivity(db, id, 'request_updated', { changes }, at);
      if (priorityChanged) {
        const details = { from: before.priority, to: after.priority, ...origin };
        recordActivity(db, id, 'priority_changed', details, at);
      }
      if (assigneeChanged) {
        const details = { from: before.assignee?.name ?? null, to: after.assignee?.name ?? null, ...origin };
        recordActivity(db, id, 'assignment_changed', { ...details, ...(decision && { decision }) }, at);
      }
      if (!statusChanged) return null;
      recordActivity(db, id, 'status_changed', { from: before.status, to: after.status }, at);
      events.publish('request_status_changed', id, at);
      return integrations.enqueueStatusChanged(after, before.status, at);
    });
  }

  function assignIfUnassigned(id: number, origin: ChangeOrigin, memberId?: number): ActionResult {
    return transaction(db, () => {
      const request = get(id);
      if (request.status === 'completed') return { applied: false, reason: 'request_completed' };
      if (request.assignee) return { applied: false, reason: 'already_assigned' };
      if (memberId !== undefined) {
        applyChanges(id, { assigneeId: memberId }, origin);
        return { applied: true };
      }
      const decision = chooseAssignee(db);
      if (!decision) return { applied: false, reason: 'no_eligible_members' };
      applyChanges(id, { assigneeId: decision.memberId }, origin, decision);
      return { applied: true };
    });
  }

  return {
    get,

    list: (filters: RequestFilters): ClientRequest[] => listRequests(db, filters, toIso(now())),

    /** Returns the request as it stands after any automation rules have reacted to it. */
    create(input: CreateRequestInput, at = toIso(now())): ClientRequest {
      const id = transaction(db, () => {
        const { customerName, title, description, priority } = input;
        const contactEmail = input.contactEmail ?? null;
        const contactPhone = input.contactPhone ?? null;
        requireContact(contactEmail, contactPhone);
        const assignee = resolveAssignee(input.assigneeId ?? null);

        const requestId = insertRequest(db, {
          customerName,
          title,
          description,
          priority,
          status: 'new',
          contactEmail,
          contactPhone,
          assignee,
          createdAt: at,
          updatedAt: at,
          completedAt: null,
          sla: { ...sla.deadline(priority, at), breachedAt: null },
        });
        const details = { customerName, priority, assignee: assignee?.name ?? null };
        recordActivity(db, requestId, 'request_created', details, at);
        events.publish('request_created', requestId, at);
        return requestId;
      });
      events.dispatchPending();
      return get(id);
    },

    /**
     * Saves a person's change, lets automation react, then makes the first delivery attempt. Only
     * the save can fail the call: what follows is already committed and recorded separately.
     */
    async update(
      id: number,
      patch: UpdateRequestInput,
    ): Promise<{ request: ClientRequest; integration: DeliveryResult | null }> {
      const notificationId = transaction(db, () => {
        // Capture the old deadline and run its synchronous rules before editing. If the edit is
        // rejected, the worker can still record the breach in its own cycle.
        if (sla.recordBreaches(id) > 0) events.dispatchPending();
        return applyChanges(id, patch, { source: 'manual' });
      });
      events.dispatchPending();
      const request = get(id);
      const integration = notificationId === null ? null : await integrations.deliver(notificationId, 'initial');
      return { request, integration };
    },

    /** The manual action. Unlike a rule, the person asking for it is told why it did not apply. */
    smartAssign(id: number): ClientRequest {
      const result = assignIfUnassigned(id, { source: 'smart_assign' });
      if (!result.applied) throw conflict(result.reason.toUpperCase(), SKIP_MESSAGES[result.reason]);
      return get(id);
    },

    /**
     * For automation. The current state is checked inside the same transaction as the change, so a
     * rule can never replace an existing assignment. Without a member, the lightest workload wins.
     */
    assignIfUnassigned,

    escalate(id: number, origin: ChangeOrigin): ActionResult {
      return transaction(db, () => {
        const request = get(id);
        if (request.status === 'completed') return { applied: false, reason: 'request_completed' };
        if (request.priority === 'high') return { applied: false, reason: 'already_high' };
        applyChanges(id, { priority: 'high' }, origin);
        return { applied: true };
      });
    },
  };
}
