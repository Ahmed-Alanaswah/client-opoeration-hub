import { z } from 'zod';
import { PRIORITIES, STATUSES } from '../../shared/domain.js';
import { idFromQuery, listLimit, oneOf, positiveId, requiredText } from '../../shared/validation.js';
import { EVENT_TYPES } from '../events/event-queue.js';

export const ASSIGNMENT_STATES = ['assigned', 'unassigned'] as const;
export const ACTION_TYPES = ['smart_assign', 'assign_member', 'escalate_priority', 'create_alert'] as const;
export const EXECUTION_RESULTS = ['success', 'skipped', 'failed'] as const;

/**
 * The whole rule language. A rule is data chosen from these lists and is never evaluated as code,
 * so nothing a user types can reach SQL or JavaScript.
 */
export const ruleSchema = z
  .strictObject({
    name: requiredText('Rule name', 120),
    enabled: z.boolean({ error: 'Enabled must be true or false' }).default(true),
    trigger: oneOf('Trigger', EVENT_TYPES),
    /** Null means "any". All given conditions must match. */
    conditions: z
      .strictObject({
        priority: oneOf('Priority', PRIORITIES).nullable().default(null),
        status: oneOf('Status', STATUSES).nullable().default(null),
        assignment: oneOf('Assignment', ASSIGNMENT_STATES).nullable().default(null),
      })
      .default({ priority: null, status: null, assignment: null }),
    action: z.discriminatedUnion(
      'type',
      [
        z.strictObject({ type: z.literal('smart_assign') }),
        z.strictObject({ type: z.literal('assign_member'), memberId: positiveId }),
        z.strictObject({ type: z.literal('escalate_priority') }),
        z.strictObject({ type: z.literal('create_alert') }),
      ],
      { error: `Action must be one of: ${ACTION_TYPES.join(', ')}` },
    ),
  })
  // Reject rules that could never do anything, instead of letting them fail silently every time.
  .superRefine(({ trigger, conditions, action }, ctx) => {
    const reject = (field: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: ['conditions', field], message });
    const assigns = action.type === 'smart_assign' || action.type === 'assign_member';
    if (assigns && conditions.assignment === 'assigned') {
      reject('assignment', 'Assignment actions only apply to unassigned requests');
    }
    if (action.type === 'escalate_priority' && conditions.priority === 'high') {
      reject('priority', 'A high-priority request cannot be escalated');
    }
    if (action.type !== 'create_alert' && conditions.status === 'completed') {
      reject('status', 'Only an alert can be created for a completed request');
    }
    if (trigger === 'request_created' && conditions.status !== null && conditions.status !== 'new') {
      reject('status', 'A request is always new when it is created');
    }
  });
export type RuleInput = z.infer<typeof ruleSchema>;

export const ruleToggleSchema = z.strictObject({
  enabled: z.boolean({ error: 'Enabled must be true or false' }),
});

export const executionFilters = z.object({
  ruleId: idFromQuery.optional(),
  result: oneOf('Result', EXECUTION_RESULTS).optional(),
  limit: listLimit,
});
export type ExecutionFilters = z.infer<typeof executionFilters>;
