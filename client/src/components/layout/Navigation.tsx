import { useTranslation } from 'react-i18next';
import { ROUTES, useCurrentRoute, type Route } from '../../hooks/useCurrentRoute';
import { PAGES } from '../../pages';
import { Icon, type IconName } from '../ui/Icon';

export const ROUTE_ICONS: Record<Route, IconName> = {
  dashboard: 'dashboard',
  board: 'board',
  automations: 'bolt',
  sla: 'clock',
  activity: 'pulse',
  integrations: 'plug',
};

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const current = useCurrentRoute();
  return (
    <nav aria-label={t('app.navigation')}>
      <ul className="space-y-1">
        {ROUTES.map((route) => (
          <li key={route}>
            <a
              href={`#${route}`}
              aria-current={route === current ? 'page' : undefined}
              onClick={onNavigate}
              onPointerEnter={PAGES[route].preload}
              onFocus={PAGES[route].preload}
              className="relative flex items-center gap-3 rounded-control px-3 py-2.5 text-sm text-brand-100 transition-colors duration-150 before:absolute before:inset-y-2 before:start-0 before:w-0.75 before:scale-y-0 before:rounded-full before:bg-brand-300 before:transition-transform before:duration-200 hover:bg-brand-800 hover:text-white focus-visible:outline-brand-200 aria-[current=page]:bg-brand-800 aria-[current=page]:font-medium aria-[current=page]:text-white aria-[current=page]:before:scale-y-100"
            >
              <Icon name={ROUTE_ICONS[route]} className="size-5" />
              {t(`nav.${route}`)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
