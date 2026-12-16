import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '../ui/Button';
import { Brand } from './Brand';
import { Navigation } from './Navigation';
import { Preferences } from './Preferences';

/** A top bar with a drawer. The drawer is a modal dialog, so the browser manages focus and Escape. */
export function MobileNavigation({ onSearch }: { onSearch: () => void }) {
  const { t } = useTranslation();
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();

  // The drawer is hidden on wide screens; left open, it would still block the page.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)');
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-brand-900 px-4 py-2.5 lg:hidden">
      <Brand />
      <div className="flex gap-1">
        <IconButton
          icon="search"
          label={t('search.title')}
          tone="inverse"
          aria-haspopup="dialog"
          onClick={onSearch}
        />
        <IconButton
          icon="menu"
          label={t('app.openMenu')}
          tone="inverse"
          aria-haspopup="dialog"
          onClick={() => drawer.current?.showModal()}
        />
      </div>
      <dialog
        ref={drawer}
        aria-label={t('app.navigation')}
        onClick={(event) => event.target === event.currentTarget && close()}
        className="ms-0 me-auto h-dvh max-h-none w-72 max-w-[85vw] bg-brand-900 shadow-overlay transition-[translate,overlay,display] transition-discrete duration-200 ease-out not-open:-translate-x-full backdrop:bg-scrim/50 backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-200 open:backdrop:opacity-100 rtl:not-open:translate-x-full starting:open:-translate-x-full starting:open:backdrop:opacity-0 rtl:starting:open:translate-x-full"
      >
        <div className="flex h-full flex-col gap-6 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <Brand />
            <IconButton icon="close" label={t('common.close')} tone="inverse" onClick={close} />
          </div>
          <Navigation onNavigate={close} />
          <div className="mt-auto">
            <Preferences />
          </div>
        </div>
      </dialog>
    </div>
  );
}
