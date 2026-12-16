import type {
  ActivityEntry,
  AutomationExecution,
  AutomationRule,
  AutomationRuleInput,
  ClientRequest,
  DashboardMetrics,
  DeliveryAttempt,
  IntegrationEvent,
  Priority,
  RequestInput,
  SimulationMode,
  SlaPolicy,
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
  if (response.status === 204) return undefined as T;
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

/** Builds a query string, leaving out empty values. */
const search = (filters: Record<string, string>) =>
  new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString();

const getData = async <T>(path: string) => (await call<{ data: T }>('GET', path)).data;

export const api = {
  requests: (filters: Record<string, string>) =>
    call<{ data: ClientRequest[]; serverTime: string }>('GET', `/requests?${search(filters)}`),
  teamMembers: () => getData<TeamMember[]>('/team-members'),
  activity: (requestId?: number) =>
    getData<ActivityEntry[]>(`/activity${requestId ? `?requestId=${requestId}` : ''}`),
  integrations: (status: string, limit = '') =>
    getData<IntegrationEvent[]>(`/integrations?${search({ status, limit })}`),
  deliveryAttempts: (id: number) => getData<DeliveryAttempt[]>(`/integrations/${id}/attempts`),
  retryDelivery: (id: number) => call<{ data: IntegrationEvent }>('POST', `/integrations/${id}/retry`),
  simulation: () => getData<{ mode: SimulationMode }>('/simulation'),
  setSimulation: (mode: SimulationMode) => call('PUT', '/simulation', { mode }),
  createRequest: (input: Omit<RequestInput, 'status'>) =>
    call<{ data: ClientRequest }>('POST', '/requests', input),
  updateRequest: (id: number, patch: Partial<RequestInput>) =>
    call<UpdateResult>('PATCH', `/requests/${id}`, patch),
  smartAssign: (id: number) => call<{ data: ClientRequest }>('POST', `/requests/${id}/smart-assign`),
  dashboard: () => getData<DashboardMetrics>('/dashboard'),
  slaPolicies: () => getData<SlaPolicy[]>('/sla/policies'),
  updateSlaPolicies: (minutes: Record<Priority, number>) => call('PUT', '/sla/policies', minutes),
  automationRules: () => getData<AutomationRule[]>('/automations/rules'),
  automationExecutions: (filters: Record<string, string>) =>
    getData<AutomationExecution[]>(`/automations/executions?${search(filters)}`),
  createRule: (rule: AutomationRuleInput) => call('POST', '/automations/rules', rule),
  replaceRule: (id: number, rule: AutomationRuleInput) => call('PUT', `/automations/rules/${id}`, rule),
  setRuleEnabled: (id: number, enabled: boolean) => call('PATCH', `/automations/rules/${id}`, { enabled }),
  deleteRule: (id: number) => call<void>('DELETE', `/automations/rules/${id}`),
};
