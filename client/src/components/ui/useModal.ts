import { useLayoutEffect, useRef } from 'react';

/** How every modal dialog appears and leaves. The backdrop fades with it. */
export const MODAL =
  'bg-surface text-ink opacity-0 shadow-overlay transition-[opacity,translate,overlay,display] transition-discrete duration-150 ease-out backdrop:bg-scrim/50 backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-150 open:opacity-100 open:backdrop:opacity-100 starting:open:opacity-0 starting:open:backdrop:opacity-0';

/**
 * Keeps a `<dialog>` open for as long as it is rendered. Focus starts on the element marked
 * `data-autofocus`, or on the title of a dialog that is there to be read. `onClose` runs once the dialog has left the screen, so closing through the
 * returned action keeps the exit visible.
 */
export function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    mounted.current = true;
    dialog.showModal();
    // The browser would choose the close button, which comes first.
    (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector<HTMLElement>('h2'))?.focus();
    return () => {
      mounted.current = false;
      // Closing returns the focus to where it was, also when the Back button removed the dialog.
      dialog.close();
    };
  }, []);

  const afterExit = async () => {
    await Promise.allSettled(ref.current?.getAnimations().map((animation) => animation.finished) ?? []);
    // Another dialog may have replaced this one in the meantime; it must not be closed.
    if (mounted.current && !ref.current?.open) onClose();
  };

  return { close: () => ref.current?.close(), props: { ref, onClose: afterExit } };
}
