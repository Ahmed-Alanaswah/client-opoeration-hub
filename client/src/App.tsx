import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityView } from './ActivityView';
import { Board } from './Board';
import { NoticeContext, type Notice } from './hooks';
import { LANGUAGES } from './i18n';
import { IntegrationsView } from './IntegrationsView';
import { Technical } from './ui';

const VIEWS = { board: Board, activity: ActivityView, integrations: IntegrationsView };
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

function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('app.language')} className="ms-auto flex gap-1 py-2 text-sm">
      {Object.entries(LANGUAGES).map(([code, { name }]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={i18n.language === code}
          onClick={() => i18n.changeLanguage(code)}
          className="rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-100 aria-pressed:bg-slate-200 aria-pressed:font-medium aria-pressed:text-slate-900"
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function App() {
  const { t } = useTranslation();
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

  const View = VIEWS[view];
  return (
    <NoticeContext value={notify}>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
          <h1 className="py-3 font-semibold">{t('app.title')}</h1>
          <nav aria-label={t('app.navigation')} className="flex gap-5 text-sm">
            {(Object.keys(VIEWS) as ViewKey[]).map((key) => (
              <a
                key={key}
                href={`#${key}`}
                aria-current={key === view ? 'page' : undefined}
                className="border-b-2 border-transparent py-3 text-slate-600 hover:text-slate-900 aria-[current=page]:border-teal-800 aria-[current=page]:font-medium aria-[current=page]:text-slate-900"
              >
                {t(`nav.${key}`)}
              </a>
            ))}
          </nav>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6">
        <View />
      </main>

      <div aria-live="polite" className="fixed end-4 bottom-4 z-10 max-w-md">
        {notice && (
          <div
            className={`flex items-start gap-4 rounded-md border px-4 py-3 text-sm shadow-lg ${NOTICE_STYLES[notice.tone]}`}
          >
            <div>
              <p>
                {t(`notice.${notice.message}`, { ref: notice.ref })}
                {notice.error && ` ${t(`errors.${notice.error}`)}`}
              </p>
              {notice.detail && (
                <p>
                  <Technical>{notice.detail}</Technical>
                </p>
              )}
            </div>
            <button type="button" className="font-medium underline" onClick={() => setNotice(null)}>
              {t('common.dismiss')}
            </button>
          </div>
        )}
      </div>
    </NoticeContext>
  );
}
