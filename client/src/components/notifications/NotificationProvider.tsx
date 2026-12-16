import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { NoticeContext, type Notice } from './notice';
import { NoticeBanner } from './NoticeBanner';

const SUCCESS_DURATION_MS = 5000;

/** Shows one notice at a time; a newer one replaces it. A dismissed notice leaves once it has faded out. */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<{ notice: Notice; id: number; open: boolean } | null>(null);

  const notify = useCallback(
    (notice: Notice) => setShown((previous) => ({ notice, id: (previous?.id ?? 0) + 1, open: true })),
    [],
  );
  const dismiss = () => setShown((current) => current && { ...current, open: false });

  // Problems stay on screen until dismissed; confirmations clear themselves.
  const expires = shown?.open && shown.notice.tone === 'success';
  useEffect(() => {
    if (!expires) return;
    const timer = setTimeout(dismiss, SUCCESS_DURATION_MS);
    return () => clearTimeout(timer);
  }, [expires, shown?.id]);

  return (
    <NoticeContext value={notify}>
      {children}
      <div aria-live="polite" className="fixed end-4 bottom-4 z-20 w-[calc(100%-2rem)] max-w-md">
        {shown && (
          <NoticeBanner
            key={shown.id}
            notice={shown.notice}
            open={shown.open}
            onDismiss={dismiss}
            onExited={() => setShown(null)}
          />
        )}
      </div>
    </NoticeContext>
  );
}
