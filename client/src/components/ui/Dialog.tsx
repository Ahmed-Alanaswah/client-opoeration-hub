import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './Button';
import { MODAL, useModal } from './useModal';

const PLACEMENTS = {
  center:
    'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-card not-open:translate-y-2 starting:open:translate-y-2',
  // Full height, on the side where reading ends.
  end: 'my-0 ms-auto me-0 h-dvh max-h-none w-full not-open:translate-x-16 starting:open:translate-x-16 rtl:not-open:-translate-x-16 rtl:starting:open:-translate-x-16',
};

/** A modal dialog that is open for as long as it is rendered. `children` receives the close action. */
export function Dialog({
  title,
  description,
  width,
  placement = 'center',
  role,
  onClose,
  children,
}: {
  title: string;
  description?: string | undefined;
  width: string;
  placement?: keyof typeof PLACEMENTS;
  role?: 'alertdialog';
  onClose: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const { t } = useTranslation();
  const { close, props } = useModal(onClose);
  return (
    <dialog
      {...props}
      role={role}
      aria-labelledby="dialog-title"
      aria-describedby={description ? 'dialog-description' : undefined}
      className={`scroll-pb-24 overflow-y-auto overscroll-contain ${MODAL} ${PLACEMENTS[placement]} ${width}`}
    >
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 id="dialog-title" tabIndex={-1} className="text-lg font-semibold outline-none">
            {title}
          </h2>
          {description && (
            <p id="dialog-description" className="mt-0.5 text-sm wrap-anywhere text-muted">
              <bdi>{description}</bdi>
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
