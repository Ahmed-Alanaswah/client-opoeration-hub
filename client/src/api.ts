import type { en } from './i18n/en';

// Canonical API values, in display order. Labels come from the translation resources.
export const STATUSES = ['new', 'in_progress', 'waiting_for_customer', 'completed'] as const;
export const PRIORITIES = ['high', 'medium', 'low'] as const;
export const INTEGRATION_STATUSES = ['pending', 'delivered', 'failed'] as const;
export const SIMULATION_MODES = ['success', 'failure', 'timeout'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];
export type SimulationMode = (typeof SIMULATION_MODES)[number];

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
  action: keyof typeof en.activity.actions;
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

export type ErrorCode = keyof typeof en.errors;

/** `message` is English text for developers; the interface translates `code` instead. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details: { field: string }[] = [],
  ) {
    super(message);
  }
}

const ERROR_CODES: readonly string[] = [
  'NETWORK',
  'VALIDATION_ERROR',
  'BAD_REQUEST',
  'NOT_FOUND',
  'INTERNAL_ERROR',
] satisfies ErrorCode[];

export const errorCode = (error: Error): ErrorCode =>
  error instanceof ApiError && ERROR_CODES.includes(error.code)
    ? (error.code as ErrorCode)
    : 'INTERNAL_ERROR';

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    throw new ApiError('NETWORK', 'The server could not be reached');
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || json === null) {
    throw new ApiError(
      json?.error?.code ?? 'INTERNAL_ERROR',
      json?.error?.message ?? `Unexpected response (HTTP ${response.status})`,
      json?.error?.details,
    );
  }
  return json;
}

const getData = async <T>(path: string) => (await call<{ data: T }>('GET', path)).data;

export const api = {
  requests: (filters: { status: string; priority: string }) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    return getData<ClientRequest[]>(`/requests?${query}`);
  },
  teamMembers: () => getData<TeamMember[]>('/team-members'),
  activity: (requestId?: number) =>
    getData<ActivityEntry[]>(`/activity${requestId ? `?requestId=${requestId}` : ''}`),
  integrations: (status: string) =>
    getData<IntegrationEvent[]>(`/integrations${status ? `?status=${status}` : ''}`),
  simulation: () => getData<{ mode: SimulationMode }>('/simulation'),
  setSimulation: (mode: SimulationMode) => call('PUT', '/simulation', { mode }),
  createRequest: (input: Omit<RequestInput, 'status'>) =>
    call<{ data: ClientRequest }>('POST', '/requests', input),
  updateRequest: (id: number, patch: Partial<RequestInput>) =>
    call<UpdateResult>('PATCH', `/requests/${id}`, patch),
};
