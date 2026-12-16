import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

/** An empty status means "any". */
export const useIntegrationEvents = (status: string) =>
  useQuery({
    queryKey: ['integrations', status],
    queryFn: () => api.integrations(status),
    placeholderData: keepPreviousData,
  });

/** `attempts` is part of the key so that a new attempt is fetched as soon as the event shows it. */
export const useDeliveryAttempts = (id: number, attempts: number) =>
  useQuery({
    queryKey: ['integration-attempts', id, attempts],
    queryFn: () => api.deliveryAttempts(id),
    placeholderData: keepPreviousData,
  });

export const useSimulation = () => useQuery({ queryKey: ['simulation'], queryFn: api.simulation });
