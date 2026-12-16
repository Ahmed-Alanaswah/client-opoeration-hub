import type {
  ActivityEntry,
  ClientRequest,
  IntegrationEvent,
  RequestInput,
  SimulationMode,
  TeamMember,
  UpdateResult,
} from './contracts';
import { ApiError } from './errors';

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
