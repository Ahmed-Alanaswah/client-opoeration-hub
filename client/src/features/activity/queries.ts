import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';

/** History of one request, or of all requests when no id is given. */
export const useActivity = (requestId?: number) =>
  useQuery({
    queryKey: requestId === undefined ? ['activity'] : ['activity', requestId],
    queryFn: () => api.activity(requestId),
  });
