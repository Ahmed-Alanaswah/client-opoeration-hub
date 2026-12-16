import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** The heading of a page. It also names the browser tab. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  const { t } = useTranslation();
  const app = t('app.title');
  useEffect(() => {
    document.title = `${title} · ${app}`;
  }, [title, app]);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance rtl:tracking-normal">{title}</h1>
        <p className="mt-1 max-w-prose text-sm text-muted">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}
