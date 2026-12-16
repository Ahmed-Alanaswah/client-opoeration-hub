import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { NotificationProvider } from '../components/notifications/NotificationProvider';

// Created once per page load. Polling keeps the board current when colleagues or API clients make changes.
// The server usually runs on this device, so requests are sent even when the browser reports no network.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchInterval: 15_000, retry: 1, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>{children}</NotificationProvider>
    </QueryClientProvider>
  );
}
