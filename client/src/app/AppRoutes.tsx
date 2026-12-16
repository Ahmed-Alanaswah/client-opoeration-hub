import type { ComponentType } from 'react';
import { useCurrentRoute, type Route } from '../hooks/useCurrentRoute';
import { ActivityPage } from '../pages/ActivityPage';
import { BoardPage } from '../pages/BoardPage';
import { IntegrationsPage } from '../pages/IntegrationsPage';

const PAGES: Record<Route, ComponentType> = {
  board: BoardPage,
  activity: ActivityPage,
  integrations: IntegrationsPage,
};

export function AppRoutes() {
  const Page = PAGES[useCurrentRoute()];
  return <Page />;
}
