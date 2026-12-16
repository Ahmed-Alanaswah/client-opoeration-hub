import { useSyncExternalStore } from 'react';

export const ROUTES = ['dashboard', 'board', 'automations', 'sla', 'activity', 'integrations'] as const;
export type Route = (typeof ROUTES)[number];

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const readHash = () => window.location.hash;

function parse(hash: string): { route: Route; params: URLSearchParams } {
  const [name, query] = hash.slice(1).split('?');
  return { route: ROUTES.find((route) => route === name) ?? 'board', params: new URLSearchParams(query) };
}

/** A link to a page, optionally with its filters. Empty values are left out. */
export function routeHref(route: Route, params: Record<string, string> = {}): string {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  return `#${route}${query && `?${query}`}`;
}

/** The URL hash is the only place the current route is kept; unknown hashes show the board. */
export const useCurrentRoute = () => parse(useSyncExternalStore(subscribe, readHash)).route;

/**
 * Filters of the current page, kept in the hash so that other pages can link to a filtered view.
 * Changing a filter replaces the history entry, so Back still leaves the page.
 */
export function useRouteFilters<K extends string>(route: Route, keys: readonly K[]) {
  const { params } = parse(useSyncExternalStore(subscribe, readHash));
  const filters = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? ''])) as Record<K, string>;
  const setFilters = (next: Record<K, string>) => window.location.replace(routeHref(route, next));
  return [filters, setFilters] as const;
}
