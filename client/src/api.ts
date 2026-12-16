export type Status = 'new' | 'in_progress' | 'waiting_for_customer' | 'completed';
export type Priority = 'low' | 'medium' | 'high';
export type IntegrationStatus = 'pending' | 'delivered' | 'failed';
export type SimulationMode = 'success' | 'failure' | 'timeout';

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
  action: string;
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

export class ApiError extends Error {
  constructor(
    message: string,
    readonly details: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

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
    throw new ApiError('The server could not be reached. Check that it is running, then try again.');
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || json === null) {
    throw new ApiError(
      json?.error?.message ?? `The server did not respond as expected (HTTP ${response.status}).`,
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
