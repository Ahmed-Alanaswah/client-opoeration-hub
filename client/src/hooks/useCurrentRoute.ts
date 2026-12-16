import { useSyncExternalStore } from 'react';

export const ROUTES = ['dashboard', 'board', 'automations', 'sla', 'activity', 'integrations'] as const;
export type Route = (typeof ROUTES)[number];

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const readHash = () => window.location.hash;
const useHash = () => useSyncExternalStore(subscribe, readHash);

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
export const useCurrentRoute = () => parse(useHash()).route;

/**
 * Filters of the current page, kept in the hash so that other pages can link to a filtered view.
 * Changing a filter replaces the history entry, so Back still leaves the page.
 */
export function useRouteFilters<K extends string>(route: Route, keys: readonly K[]) {
  const { params } = parse(useHash());
  const filters = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? ''])) as Record<K, string>;
  const setFilters = (next: Record<K, string>) => window.location.replace(routeHref(route, next));
  return [filters, setFilters] as const;
}

/**
 * Something shown over the current page: a request's details (`request=9`), or a form for a new
 * request or rule (`new`). It is part of the address, so it can be linked to and Back closes it.
 */
export type Overlay = 'request' | 'rule';

export const useOverlay = (name: Overlay) => parse(useHash()).params.get(name);

export function openOverlay(name: Overlay, value: string) {
  const { route, params } = parse(readHash());
  const shown = params.get(name);
  if (shown === value) return;
  const href = routeHref(route, { ...Object.fromEntries(params), [name]: value });
  // One that is still leaving the screen is replaced, so that Back does not return to it.
  const state = shown ? window.history.state : { openedHere: true };
  if (shown) window.location.replace(href);
  else window.location.hash = href;
  window.history.replaceState(state, '');
}

/** Goes back when the overlay added the history entry, so that Back does not open it again. */
export function closeOverlay(name: Overlay) {
  if (window.history.state?.openedHere) return window.history.back();
  const { route, params } = parse(readHash());
  params.delete(name);
  window.location.replace(routeHref(route, Object.fromEntries(params)));
}
