// Canonical API values, in display order. Labels come from the translation resources.
export const STATUSES = ['new', 'in_progress', 'waiting_for_customer', 'completed'] as const;
export const PRIORITIES = ['high', 'medium', 'low'] as const;
export const INTEGRATION_STATUSES = ['pending', 'delivered', 'failed'] as const;
export const SIMULATION_MODES = ['success', 'failure', 'timeout'] as const;
export const SLA_STATUSES = ['breached', 'due_soon', 'on_track', 'met', 'missed'] as const;
export const TRIGGERS = ['request_created', 'request_status_changed', 'sla_breached'] as const;
export const ASSIGNMENT_STATES = ['unassigned', 'assigned'] as const;
export const ACTION_TYPES = ['smart_assign', 'assign_member', 'escalate_priority', 'create_alert'] as const;
export const EXECUTION_RESULTS = ['success', 'skipped', 'failed'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];
export type SimulationMode = (typeof SIMULATION_MODES)[number];
export type SlaStatus = (typeof SLA_STATUSES)[number];
export type Trigger = (typeof TRIGGERS)[number];
export type AssignmentState = (typeof ASSIGNMENT_STATES)[number];
export type ActionType = (typeof ACTION_TYPES)[number];
export type ExecutionResult = (typeof EXECUTION_RESULTS)[number];

export type ActivityAction =
  | 'request_created'
  | 'request_updated'
  | 'status_changed'
  | 'priority_changed'
  | 'assignment_changed'
  | 'sla_breached'
  | 'alert_created'
  | 'automation_failed'
  | 'integration_delivered'
  | 'integration_failed';

export interface TeamMember {
  id: number;
  name: string;
  role: string;
}

export interface RequestSla {
  status: SlaStatus;
  dueAt: string;
}

export interface ClientRequest {
  id: number;
  customerName: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  contactEmail: string | null;
  contactPhone: string | null;
  assignee: TeamMember | null;
  createdAt: string;
  updatedAt: string;
  /** Null for requests completed before SLA tracking existed. */
  sla: RequestSla | null;
}

export interface RequestInput {
  customerName: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  contactEmail: string;
  contactPhone: string;
  assigneeId: number | null;
}

export interface ActivityEntry {
  id: number;
  requestId: number;
  requestTitle: string;
  action: ActivityAction;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface IntegrationEvent {
  id: number;
  eventId: string;
  requestId: number;
  requestTitle: string;
  payload: { request: { previousStatus: Status; status: Status } };
  status: IntegrationStatus;
  attempts: number;
  createdAt: string;
  lastAttemptAt: string | null;
  responseStatus: number | null;
  lastError: string | null;
  nextAttemptAt: string | null;
  finalFailure: boolean;
}

export interface DeliveryAttempt {
  attempt: number;
  source: 'initial' | 'automatic' | 'manual';
  outcome: 'in_progress' | 'delivered' | 'failed' | 'abandoned';
  startedAt: string;
  responseStatus: number | null;
  error: string | null;
}

export interface SlaPolicy {
  priority: Priority;
  resolutionMinutes: number;
  updatedAt: string;
}

export interface AutomationRuleInput {
  name: string;
  enabled: boolean;
  trigger: Trigger;
  /** Null means "any". */
  conditions: { priority: Priority | null; status: Status | null; assignment: AssignmentState | null };
  action: { type: Exclude<ActionType, 'assign_member'> } | { type: 'assign_member'; memberId: number };
}

export interface AutomationRule extends AutomationRuleInput {
  id: number;
  isDemo: boolean;
}

export interface AutomationExecution {
  id: number;
  ruleName: string;
  requestId: number;
  requestTitle: string;
  trigger: Trigger;
  action: ActionType;
  result: ExecutionResult;
  reason:
    | 'conditions_not_met'
    | 'already_assigned'
    | 'already_high'
    | 'request_completed'
    | 'no_eligible_members'
    | null;
  error: string | null;
  executedAt: string;
}

export interface Alert {
  id: number;
  requestId: number;
  requestTitle: string;
  ruleName: string;
  trigger: Trigger;
  createdAt: string;
}

export interface DashboardMetrics {
  generatedAt: string;
  requests: {
    total: number;
    open: number;
    completed: number;
    unassigned: number;
    byStatus: Record<Status, number>;
    byPriority: Record<Priority, number>;
    averageResolutionSeconds: number | null;
  };
  sla: Record<SlaStatus, number>;
  integrations: { failed: number; retryScheduled: number; finalFailure: number };
  workload: { id: number; name: string; activeRequests: number }[];
  alerts: Alert[];
}

export interface UpdateResult {
  data: ClientRequest;
  /** Null when the update did not change the status, so nothing had to be sent. */
  integration: { status: IntegrationStatus; error: string | null } | null;
}
