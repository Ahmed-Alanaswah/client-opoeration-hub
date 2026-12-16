import { useSyncExternalStore } from 'react';

export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];

/** Also read by the script in index.html, which applies the theme before the first paint. */
const STORAGE_KEY = 'hub.theme';
const listeners = new Set<() => void>();

/** `data-theme` on the document is where the choice is kept; without it the colours follow the device. */
const readTheme = () => (document.documentElement.dataset.theme as Theme | undefined) ?? 'system';

export function setTheme(theme: Theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked by browser settings; the theme still applies to the current page.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

export const useTheme = () => useSyncExternalStore(subscribe, readTheme);
