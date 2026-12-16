import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { AutomationRuleInput } from '../../api/contracts';
import { errorCode } from '../../api/errors';
import { useNotify, type Notice } from '../../components/notifications/notice';

function useRuleMutation<T>(mutationFn: (input: T) => Promise<unknown>, success: Notice['message']) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  return useMutation({
    mutationFn,
    onSuccess: () => notify({ tone: 'success', message: success }),
    onError: (error) => notify({ tone: 'error', message: 'ruleNotSaved', error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['automation-rules'] }),
  });
}

/** Creates a rule, or replaces the one with the given id. */
export const useSaveRule = (id: number | null) =>
  useRuleMutation(
    (input: AutomationRuleInput) => (id === null ? api.createRule(input) : api.replaceRule(id, input)),
    'ruleSaved',
  );

export const useToggleRule = (id: number) =>
  useRuleMutation((enabled: boolean) => api.setRuleEnabled(id, enabled), 'ruleSaved');

export const useDeleteRule = (id: number) => useRuleMutation(() => api.deleteRule(id), 'ruleDeleted');
