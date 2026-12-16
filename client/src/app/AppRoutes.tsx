import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { Suspense, useEffect } from 'react';
import { LoadBoundary } from '../components/ui/LoadBoundary';
import { PageSkeleton } from '../components/ui/Skeleton';
import { useCurrentRoute } from '../hooks/useCurrentRoute';
import { preloadLazyComponents } from '../lib/lazyComponent';
import { PAGES } from '../pages';

export function AppRoutes() {
  const route = useCurrentRoute();
  const Page = PAGES[route];
  return (
    <LoadBoundary key={route}>
      <Suspense fallback={<PageSkeleton />}>
        <div className="animate-fade">
          <Page />
        </div>
        <PreloadRest />
      </Suspense>
    </LoadBoundary>
  );
}

/** Waits until the page it stands beside has its data, so that the first view never competes with it. */
function PreloadRest() {
  const queryClient = useQueryClient();
  const fetching = useIsFetching();
  useEffect(() => {
    // Read again here: the page has only just started its requests when this first runs.
    if (!queryClient.isFetching()) preloadLazyComponents();
  }, [queryClient, fetching]);
  return null;
}
