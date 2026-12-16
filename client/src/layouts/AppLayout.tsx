import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MobileNavigation } from '../components/layout/MobileNavigation';
import { Sidebar } from '../components/layout/Sidebar';
import { useCurrentRoute } from '../hooks/useCurrentRoute';

export function AppLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const route = useCurrentRoute();
  const main = useRef<HTMLElement>(null);
  const shownRoute = useRef(route);

  // A new page starts at its top, and the keyboard and screen readers continue from there.
  useEffect(() => {
    if (shownRoute.current === route) return;
    shownRoute.current = route;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [route]);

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
      <Sidebar />
      <MobileNavigation />
      <main ref={main} tabIndex={-1} className="min-w-0 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-[96rem]">{children}</div>
      </main>
    </div>
  );
}
