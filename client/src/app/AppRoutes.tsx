import type { ComponentType } from 'react';
import { useCurrentRoute, type Route } from '../hooks/useCurrentRoute';
import { ActivityPage } from '../pages/ActivityPage';
import { AutomationsPage } from '../pages/AutomationsPage';
import { BoardPage } from '../pages/BoardPage';
import { DashboardPage } from '../pages/DashboardPage';
import { IntegrationsPage } from '../pages/IntegrationsPage';
import { SlaPage } from '../pages/SlaPage';

const PAGES: Record<Route, ComponentType> = {
  dashboard: DashboardPage,
  board: BoardPage,
  automations: AutomationsPage,
  sla: SlaPage,
  activity: ActivityPage,
  integrations: IntegrationsPage,
};

export function AppRoutes() {
  const route = useCurrentRoute();
  const Page = PAGES[route];
  return (
    <div key={route} className="animate-fade">
      <Page />
    </div>
  );
}
