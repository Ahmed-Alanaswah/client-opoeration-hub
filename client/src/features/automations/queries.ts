import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

export const useAutomationRules = () => useQuery({ queryKey: ['automation-rules'], queryFn: api.automationRules });

/** An empty string means "any". */
export const useAutomationExecutions = (filters: { ruleId: string; result: string }) =>
  useQuery({
    queryKey: ['automation-executions', filters],
    queryFn: () => api.automationExecutions(filters),
    placeholderData: keepPreviousData,
  });
