// Canonical API values, in display order. Labels come from the translation resources.
export const STATUSES = ['new', 'in_progress', 'waiting_for_customer', 'completed'] as const;
export const PRIORITIES = ['high', 'medium', 'low'] as const;
export const INTEGRATION_STATUSES = ['pending', 'delivered', 'failed'] as const;
export const SIMULATION_MODES = ['success', 'failure', 'timeout'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];
export type SimulationMode = (typeof SIMULATION_MODES)[number];

export type ActivityAction =
  | 'request_created'
  | 'request_updated'
  | 'status_changed'
  | 'priority_changed'
  | 'assignment_changed'
  | 'integration_delivered'
  | 'integration_failed';

export interface TeamMember {
  id: number;
  name: string;
  role: string;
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
}

export interface UpdateResult {
  data: ClientRequest;
  /** Null when the update did not change the status, so nothing had to be sent. */
  integration: { status: IntegrationStatus; error: string | null } | null;
}
