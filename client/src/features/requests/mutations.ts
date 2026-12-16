import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { RequestInput } from '../../api/contracts';
import { errorCode } from '../../api/errors';
import { useNotify } from '../../components/notifications/notice';
import { requestRef } from '../../lib/format';

export function useCreateRequest() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn: api.createRequest,
    onSuccess: ({ data }) => {
      notify({ tone: 'success', message: 'created', ref: requestRef(data.id) });
      return queryClient.invalidateQueries();
    },
  });
}

interface RequestUpdate {
  id: number;
  patch: Partial<RequestInput>;
}
const UPDATE_REQUEST = ['update-request'];

/**
 * Updates a request and reports both outcomes separately: whether the change was saved, and
 * whether the external system was told. Callbacks live here rather than on `mutate` because a
 * status change moves the card to another column, which unmounts the component that started it.
 */
export function useUpdateRequest() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationKey: UPDATE_REQUEST,
    mutationFn: ({ id, patch }: RequestUpdate) => api.updateRequest(id, patch),
    onSuccess: ({ integration }, { id }) => {
      const ref = requestRef(id);
      if (!integration) notify({ tone: 'success', message: 'saved', ref });
      else if (integration.status === 'delivered')
        notify({ tone: 'success', message: 'savedDelivered', ref });
      else if (integration.status === 'failed')
        notify({ tone: 'warning', message: 'savedFailed', ref, detail: integration.error });
      // Still pending: an attempt was made but its outcome is unknown, so do not call it a failure.
      else notify({ tone: 'warning', message: 'savedUnknown', ref });
    },
    onError: (error, { id }) =>
      notify({ tone: 'error', message: 'notSaved', ref: requestRef(id), error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries(),
  });
}

/** Changes on their way to the server, by request, so that every view can already show them. */
export function usePendingUpdates(): Map<number, Partial<RequestInput>> {
  const updates = useMutationState({
    filters: { mutationKey: UPDATE_REQUEST, status: 'pending' },
    select: (mutation) => mutation.state.variables as RequestUpdate,
  });
  return new Map(updates.map(({ id, patch }) => [id, patch]));
}

/** Assigns the member with the lightest workload. The activity log explains the choice. */
export function useSmartAssign(id: number) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const ref = requestRef(id);
  return useMutation({
    mutationFn: () => api.smartAssign(id),
    onSuccess: ({ data }) => notify({ tone: 'success', message: 'smartAssigned', ref, name: data.assignee?.name }),
    onError: (error) => notify({ tone: 'error', message: 'notAssigned', ref, error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries(),
  });
}
