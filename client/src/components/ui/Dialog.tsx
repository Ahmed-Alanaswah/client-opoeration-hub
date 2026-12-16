import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './Button';

/**
 * A modal dialog that is open for as long as it is rendered. `children` receives the close action.
 * Focus starts on the element marked `data-autofocus`. `onClose` runs once the dialog has faded
 * out, so closing through the given action keeps the exit visible.
 */
export function Dialog({
  title,
  description,
  width,
  role,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  width: string;
  role?: 'alertdialog';
  onClose: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    dialog.current?.showModal();
    // The browser would choose the close button, which comes first.
    dialog.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      mounted.current = false;
    };
  }, []);

  const close = () => dialog.current?.close();
  const afterExit = async () => {
    await Promise.allSettled(dialog.current?.getAnimations().map((animation) => animation.finished) ?? []);
    // Another dialog may have replaced this one in the meantime; it must not be closed.
    if (mounted.current) onClose();
  };

  return (
    <dialog
      ref={dialog}
      role={role}
      onClose={afterExit}
      aria-labelledby="dialog-title"
      aria-describedby={description ? 'dialog-description' : undefined}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] scroll-pb-24 overflow-y-auto overscroll-contain rounded-card bg-surface text-ink opacity-0 shadow-overlay transition-[opacity,translate,overlay,display] transition-discrete duration-150 ease-out backdrop:bg-ink/50 backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-150 not-open:translate-y-2 open:opacity-100 open:backdrop:opacity-100 starting:open:translate-y-2 starting:open:opacity-0 starting:open:backdrop:opacity-0 ${width}`}
    >
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 id="dialog-title" className="text-lg font-semibold">
            {title}
          </h2>
          {description && (
            <p id="dialog-description" className="mt-0.5 text-sm text-muted">
              {description}
            </p>
          )}
        </div>
        <IconButton icon="close" label={t('common.close')} onClick={close} />
      </header>
      {children(close)}
    </dialog>
  );
}

/** Actions that stay in view while the dialog's content scrolls. */
export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-3 border-t border-line bg-surface px-5 py-4 sm:px-6">
      {children}
    </footer>
  );
}
