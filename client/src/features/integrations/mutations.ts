import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { errorCode } from '../../api/errors';
import { useNotify } from '../../components/notifications/notice';

export function useSetSimulation() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn: api.setSimulation,
    onError: (error) => notify({ tone: 'error', message: 'simulationNotChanged', error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['simulation'] }),
  });
}

export function useRetryDelivery(id: number) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn: () => api.retryDelivery(id),
    onSuccess: ({ data }) =>
      data.status === 'delivered'
        ? notify({ tone: 'success', message: 'retryDelivered' })
        : notify({ tone: 'warning', message: 'retryFailed', detail: data.lastError }),
    onError: (error) => notify({ tone: 'error', message: 'notRetried', error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries(),
  });
}
