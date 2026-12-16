import * as z from 'zod/mini';
import {
  ACTION_TYPES,
  ASSIGNMENT_STATES,
  PRIORITIES,
  STATUSES,
  TRIGGERS,
  type AutomationRule,
  type AutomationRuleInput,
} from '../../api/contracts';

export const MAX_RULE_NAME = 120;

/** Values as the form's controls hold them. An empty string means "any" or "not chosen". */
export const ruleFormSchema = z
  .object({
    name: z.string().check(z.trim(), z.minLength(1, 'required'), z.maxLength(MAX_RULE_NAME, 'tooLong')),
    enabled: z.boolean(),
    trigger: z.enum(TRIGGERS),
    priority: z.enum(['', ...PRIORITIES]),
    status: z.enum(['', ...STATUSES]),
    assignment: z.enum(['', ...ASSIGNMENT_STATES]),
    action: z.enum(ACTION_TYPES),
    memberId: z.string(),
  })
  // Immediate feedback only; the server makes the same checks and is the authority.
  .check(
    z.superRefine(({ trigger, priority, status, assignment, action, memberId }, ctx) => {
      const reject = (field: string, message: string) => ctx.addIssue({ code: 'custom', path: [field], message });
      if (action === 'assign_member' && !memberId) reject('memberId', 'required');
      if ((action === 'smart_assign' || action === 'assign_member') && assignment === 'assigned') {
        reject('assignment', 'neverApplies');
      }
      if (action === 'escalate_priority' && priority === 'high') reject('priority', 'neverApplies');
      if (
        (action !== 'create_alert' && status === 'completed') ||
        (trigger === 'request_created' && status !== '' && status !== 'new')
      ) {
        reject('status', 'neverApplies');
      }
    }),
  );
export type RuleFormValues = z.infer<typeof ruleFormSchema>;

export const toFormValues = (rule: AutomationRule | null): RuleFormValues => ({
  name: rule?.name ?? '',
  enabled: rule?.enabled ?? true,
  trigger: rule?.trigger ?? 'request_created',
  priority: rule?.conditions.priority ?? '',
  status: rule?.conditions.status ?? '',
  assignment: rule?.conditions.assignment ?? '',
  action: rule?.action.type ?? 'smart_assign',
  memberId: rule?.action.type === 'assign_member' ? String(rule.action.memberId) : '',
});

export const toRuleInput = (values: RuleFormValues): AutomationRuleInput => ({
  name: values.name,
  enabled: values.enabled,
  trigger: values.trigger,
  conditions: {
    priority: values.priority || null,
    status: values.status || null,
    assignment: values.assignment || null,
  },
  action:
    values.action === 'assign_member'
      ? { type: values.action, memberId: Number(values.memberId) }
      : { type: values.action },
});
