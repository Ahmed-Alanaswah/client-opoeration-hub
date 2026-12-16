import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { errorCode } from '../../api/errors';
import { useNotify } from '../../components/notifications/notice';

export function useUpdateSlaPolicies() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn: api.updateSlaPolicies,
    onSuccess: () => notify({ tone: 'success', message: 'policiesSaved' }),
    onError: (error) => notify({ tone: 'error', message: 'policiesNotSaved', error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sla-policies'] }),
  });
}
