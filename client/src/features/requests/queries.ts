import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

export const REQUEST_FILTERS = ['status', 'priority', 'sla', 'assignee'] as const;

/** An empty string means "any". */
export type RequestFilterValues = Record<(typeof REQUEST_FILTERS)[number], string>;

export const ALL_REQUESTS: RequestFilterValues = { status: '', priority: '', sla: '', assignee: '' };

/** Returns the server's time with the list, so deadlines do not depend on this device's clock. */
export const useRequests = (filters: RequestFilterValues) =>
  useQuery({
    queryKey: ['requests', filters],
    queryFn: () => api.requests(filters),
    placeholderData: keepPreviousData,
  });

export const useTeamMembers = () => useQuery({ queryKey: ['team-members'], queryFn: api.teamMembers });
