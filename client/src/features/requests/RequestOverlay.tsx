import { Suspense } from 'react';
import { LoadBoundary } from '../../components/ui/LoadBoundary';
import { closeOverlay, useOverlay } from '../../hooks/useCurrentRoute';
import { lazyComponent } from '../../lib/lazyComponent';

const NewRequestDialog = lazyComponent(async () => (await import('./NewRequestDialog')).NewRequestDialog);
const RequestDrawer = lazyComponent(async () => (await import('./RequestDrawer')).RequestDrawer);

/** A request's details, or the form for a new one, over whichever page is open. */
export function RequestOverlay() {
  const shown = useOverlay('request');
  if (!shown) return null;
  const close = () => closeOverlay('request');
  return (
    <LoadBoundary key={shown}>
      <Suspense>
        {shown === 'new' ? (
          <NewRequestDialog onClose={close} />
        ) : (
          <RequestDrawer requestId={Number(shown)} onClose={close} />
        )}
      </Suspense>
    </LoadBoundary>
  );
}
