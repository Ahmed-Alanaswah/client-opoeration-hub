import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { NotificationProvider } from '../components/notifications/NotificationProvider';

// Created once per page load. Polling keeps the board current when colleagues or API clients make changes.
const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchInterval: 15_000, retry: 1 } },
});

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>{children}</NotificationProvider>
    </QueryClientProvider>
  );
}
