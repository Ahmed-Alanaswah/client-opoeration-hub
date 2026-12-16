import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { api, type RequestInput } from './api';
import { requestRef } from './format';

export interface Notice {
  tone: 'success' | 'warning' | 'error';
  text: string;
}

export const NoticeContext = createContext<(notice: Notice) => void>(() => {});
export const useNotify = () => useContext(NoticeContext);

/**
 * Updates a request and reports both outcomes separately: whether the change was saved, and
 * whether the external system was told. Callbacks live here rather than on `mutate` because a
 * status change moves the card to another column, which unmounts the component that started it.
 */
export function useUpdateRequest(id: number) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn: (patch: Partial<RequestInput>) => api.updateRequest(id, patch),
    onSuccess: ({ integration }) => {
      const ref = requestRef(id);
      if (!integration) notify({ tone: 'success', text: `${ref} saved.` });
      else if (integration.status === 'delivered')
        notify({ tone: 'success', text: `${ref} saved. External system notified.` });
      else
        notify({
          tone: 'warning',
          text: `${ref} saved, but the external system was not notified: ${integration.error}.`,
        });
    },
    onError: (error) => notify({ tone: 'error', text: `${requestRef(id)} not saved. ${error.message}` }),
    onSettled: () => queryClient.invalidateQueries(),
  });
}
