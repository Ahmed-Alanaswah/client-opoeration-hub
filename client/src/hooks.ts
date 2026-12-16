import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { api, errorCode, type ErrorCode, type RequestInput } from './api';
import { requestRef } from './format';
import type { en } from './i18n/en';

/** Holds keys rather than text, so a visible notice follows a language change. */
export interface Notice {
  tone: 'success' | 'warning' | 'error';
  message: keyof typeof en.notice;
  ref?: string;
  error?: ErrorCode;
  /** Raw technical reason, shown untranslated. */
  detail?: string | null;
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
  const ref = requestRef(id);
  return useMutation({
    mutationFn: (patch: Partial<RequestInput>) => api.updateRequest(id, patch),
    onSuccess: ({ integration }) => {
      if (!integration) notify({ tone: 'success', message: 'saved', ref });
      else if (integration.status === 'delivered')
        notify({ tone: 'success', message: 'savedDelivered', ref });
      else if (integration.status === 'failed')
        notify({ tone: 'warning', message: 'savedFailed', ref, detail: integration.error });
      // Still pending: an attempt was made but its outcome is unknown, so do not call it a failure.
      else notify({ tone: 'warning', message: 'savedUnknown', ref });
    },
    onError: (error) => notify({ tone: 'error', message: 'notSaved', ref, error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries(),
  });
}
