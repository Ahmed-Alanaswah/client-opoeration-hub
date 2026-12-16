import { useEffect, useState, type ReactNode } from 'react';
import { NoticeContext, type Notice } from './notice';
import { NoticeBanner } from './NoticeBanner';

const SUCCESS_DURATION_MS = 5000;

/** Shows one notice at a time; a newer one replaces it. */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  // Problems stay on screen until dismissed; confirmations clear themselves.
  useEffect(() => {
    if (notice?.tone !== 'success') return;
    const timer = setTimeout(() => setNotice(null), SUCCESS_DURATION_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <NoticeContext value={setNotice}>
      {children}
      <div aria-live="polite" className="fixed end-4 bottom-4 z-10 max-w-md">
        {notice && <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />}
      </div>
    </NoticeContext>
  );
}
