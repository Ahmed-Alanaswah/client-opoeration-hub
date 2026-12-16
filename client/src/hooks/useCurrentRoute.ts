import { useSyncExternalStore } from 'react';

export const ROUTES = ['board', 'activity', 'integrations'] as const;
export type Route = (typeof ROUTES)[number];

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const readRoute = (): Route => ROUTES.find((route) => `#${route}` === window.location.hash) ?? 'board';

/** The URL hash is the only place the current route is kept; unknown hashes show the board. */
export const useCurrentRoute = () => useSyncExternalStore(subscribe, readRoute);
