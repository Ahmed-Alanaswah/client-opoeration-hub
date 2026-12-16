import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MobileNavigation } from '../components/layout/MobileNavigation';
import { Sidebar } from '../components/layout/Sidebar';
import { LoadBoundary } from '../components/ui/LoadBoundary';
import { useCurrentRoute } from '../hooks/useCurrentRoute';
import { lazyComponent } from '../lib/lazyComponent';

const CommandPalette = lazyComponent(async () => (await import('../features/search/CommandPalette')).CommandPalette);

export function AppLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const route = useCurrentRoute();
  const main = useRef<HTMLElement>(null);
  const shownRoute = useRef(route);
  const [searching, setSearching] = useState(false);

  // A new page starts at its top, and the keyboard and screen readers continue from there.
  useEffect(() => {
    if (shownRoute.current === route) return;
    shownRoute.current = route;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [route]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // `code` covers keyboards whose K key types another letter, such as Arabic.
      const isK = event.code === 'KeyK' || event.key.toLowerCase() === 'k';
      if (!isK || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      // An open dialog may hold unsaved input, so the palette does not open over it.
      if (!document.querySelector('dialog:modal')) setSearching(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const search = () => setSearching(true);
  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* A button, because a link to "#main" would replace the route kept in the hash. */}
      <button
        type="button"
        onClick={() => main.current?.focus()}
        className="sr-only z-20 rounded-control bg-surface px-4 py-2 text-sm font-medium shadow-overlay focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t('app.skipToContent')}
      </button>
      <Sidebar onSearch={search} />
      <MobileNavigation onSearch={search} />
      <main ref={main} tabIndex={-1} className="min-w-0 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-[96rem]">
          {searching && (
            <LoadBoundary>
              <Suspense>
                <CommandPalette onClose={() => setSearching(false)} />
              </Suspense>
            </LoadBoundary>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
