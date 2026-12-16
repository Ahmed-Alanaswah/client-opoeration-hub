import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

/** An empty status means "any". */
export const useIntegrationEvents = (status: string) =>
  useQuery({
    queryKey: ['integrations', status],
    queryFn: () => api.integrations(status),
    placeholderData: keepPreviousData,
  });

export const useSimulation = () => useQuery({ queryKey: ['simulation'], queryFn: api.simulation });
