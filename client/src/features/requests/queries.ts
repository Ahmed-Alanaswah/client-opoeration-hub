import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

/** An empty string means "any". */
export interface RequestFilterValues {
  status: string;
  priority: string;
}

export const useRequests = (filters: RequestFilterValues) =>
  useQuery({
    queryKey: ['requests', filters],
    queryFn: () => api.requests(filters),
    placeholderData: keepPreviousData,
  });

export const useTeamMembers = () => useQuery({ queryKey: ['team-members'], queryFn: api.teamMembers });
