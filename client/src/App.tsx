import { useCallback, useEffect, useState } from 'react';
import { ActivityView } from './ActivityView';
import { Board } from './Board';
import { NoticeContext, type Notice } from './hooks';
import { IntegrationsView } from './IntegrationsView';

const VIEWS = {
  board: { label: 'Board', View: Board },
  activity: { label: 'Activity Log', View: ActivityView },
  integrations: { label: 'Integrations', View: IntegrationsView },
};
type ViewKey = keyof typeof VIEWS;

const currentView = (): ViewKey => {
  const key = window.location.hash.slice(1);
  return key in VIEWS ? (key as ViewKey) : 'board';
};

const NOTICE_STYLES = {
  success: 'border-teal-700 bg-teal-50 text-teal-950',
  warning: 'border-amber-600 bg-amber-50 text-amber-950',
  error: 'border-red-600 bg-red-50 text-red-950',
};

export function App() {
  const [view, setView] = useState(currentView);
  const [notice, setNotice] = useState<Notice | null>(null);
  const notify = useCallback((next: Notice) => setNotice(next), []);

  useEffect(() => {
    const onHashChange = () => setView(currentView());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Problems stay on screen until dismissed; confirmations clear themselves.
  useEffect(() => {
    if (notice?.tone !== 'success') return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const { View } = VIEWS[view];
  return (
    <NoticeContext value={notify}>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
          <h1 className="py-3 font-semibold">Client Operations Hub</h1>
          <nav aria-label="Main" className="flex gap-5 text-sm">
            {Object.entries(VIEWS).map(([key, { label }]) => (
              <a
                key={key}
                href={`#${key}`}
                aria-current={key === view ? 'page' : undefined}
                className="border-b-2 border-transparent py-3 text-slate-600 hover:text-slate-900 aria-[current=page]:border-teal-800 aria-[current=page]:font-medium aria-[current=page]:text-slate-900"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6">
        <View />
      </main>

      <div aria-live="polite" className="fixed right-4 bottom-4 z-10 max-w-md">
        {notice && (
          <div
            className={`flex items-start gap-4 rounded-md border px-4 py-3 text-sm shadow-lg ${NOTICE_STYLES[notice.tone]}`}
          >
            <p>{notice.text}</p>
            <button type="button" className="font-medium underline" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        )}
      </div>
    </NoticeContext>
  );
}
