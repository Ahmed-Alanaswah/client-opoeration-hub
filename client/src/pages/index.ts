import type { ComponentType } from 'react';
import type { Route } from '../hooks/useCurrentRoute';
import { lazyComponent } from '../lib/lazyComponent';

/** Each page is a separate download. `preload` starts it early, for example when a link is pointed at. */
export const PAGES: Record<Route, ComponentType & { preload: () => void }> = {
  dashboard: lazyComponent(async () => (await import('./DashboardPage')).DashboardPage),
  board: lazyComponent(async () => (await import('./BoardPage')).BoardPage),
  automations: lazyComponent(async () => (await import('./AutomationsPage')).AutomationsPage),
  sla: lazyComponent(async () => (await import('./SlaPage')).SlaPage),
  activity: lazyComponent(async () => (await import('./ActivityPage')).ActivityPage),
  integrations: lazyComponent(async () => (await import('./IntegrationsPage')).IntegrationsPage),
};
