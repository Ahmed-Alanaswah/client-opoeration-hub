import { useTranslation } from 'react-i18next';
import { ROUTES, useCurrentRoute } from '../../hooks/useCurrentRoute';

export function Navigation() {
  const { t } = useTranslation();
  const current = useCurrentRoute();
  return (
    <nav aria-label={t('app.navigation')} className="flex gap-5 text-sm">
      {ROUTES.map((route) => (
        <a
          key={route}
          href={`#${route}`}
          aria-current={route === current ? 'page' : undefined}
          className="border-b-2 border-transparent py-3 text-slate-600 hover:text-slate-900 aria-[current=page]:border-teal-800 aria-[current=page]:font-medium aria-[current=page]:text-slate-900"
        >
          {t(`nav.${route}`)}
        </a>
      ))}
    </nav>
  );
}
