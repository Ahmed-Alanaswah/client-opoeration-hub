import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

export const useSlaPolicies = () => useQuery({ queryKey: ['sla-policies'], queryFn: api.slaPolicies });
