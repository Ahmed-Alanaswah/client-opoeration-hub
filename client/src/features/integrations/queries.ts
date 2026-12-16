import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

/** An empty status means "any". */
export const useIntegrationEvents = (status: string) =>
  useQuery({
    queryKey: ['integrations', status],
    queryFn: () => api.integrations(status),
    placeholderData: keepPreviousData,
  });

/** The most the server returns at once. */
export const LATEST_EVENTS = 500;

/** The server does not filter notifications by request, so a view of one request picks its own. */
export const useLatestIntegrationEvents = () =>
  useQuery({
    queryKey: ['integrations', 'latest'],
    queryFn: () => api.integrations('', String(LATEST_EVENTS)),
  });

/** `attempts` is part of the key so that a new attempt is fetched as soon as the event shows it. */
export const useDeliveryAttempts = (id: number, attempts: number) =>
  useQuery({
    queryKey: ['integration-attempts', id, attempts],
    queryFn: () => api.deliveryAttempts(id),
    placeholderData: keepPreviousData,
  });

export const useSimulation = () => useQuery({ queryKey: ['simulation'], queryFn: api.simulation });
