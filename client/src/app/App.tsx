import { RequestOverlay } from '../features/requests/RequestOverlay';
import { AppLayout } from '../layouts/AppLayout';
import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';

export function App() {
  return (
    <AppProviders>
      <AppLayout>
        <RequestOverlay />
        <AppRoutes />
      </AppLayout>
    </AppProviders>
  );
}
