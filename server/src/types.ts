export const STATUSES = ['new', 'in_progress', 'waiting_for_customer', 'completed'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const INTEGRATION_STATUSES = ['pending', 'delivered', 'failed'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];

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

export type ActivityAction =
  | 'request_created'
  | 'request_updated'
  | 'status_changed'
  | 'priority_changed'
  | 'assignment_changed'
  | 'integration_delivered'
  | 'integration_failed';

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
  eventType: string;
  payload: Record<string, unknown>;
  status: IntegrationStatus;
  attempts: number;
  createdAt: string;
  lastAttemptAt: string | null;
  responseStatus: number | null;
  lastError: string | null;
}
