import { useTranslation } from 'react-i18next';
import { ROUTE_ICONS } from '../../components/layout/Navigation';
import { THEME_ICONS } from '../../components/layout/Preferences';
import type { IconName } from '../../components/ui/Icon';
import { openOverlay, routeHref, ROUTES } from '../../hooks/useCurrentRoute';
import { LANGUAGES, type Language } from '../../i18n';
import { requestRef } from '../../lib/format';
import { setTheme, THEMES, useTheme } from '../../lib/theme';
import { ALL_REQUESTS, useRequests } from '../requests/queries';
import { STATUS_STYLES } from '../requests/statusStyles';
import { matchText } from './matchText';

export interface Command {
  id: string;
  icon: IconName;
  label: string;
  note?: string;
  run: () => void;
}

const MOST_REQUESTS = 8;
const RECENT_REQUESTS = 4;

/** What the palette offers for a query, in groups. Requests are searched in the list the board uses. */
export function useCommands(query: string) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const requests = useRequests(ALL_REQUESTS);
  const searched = query.trim();
  const goTo = (href: string) => () => {
    window.location.hash = href;
  };

  const actions: Command[] = [
    { id: 'new-request', icon: 'plus', label: t('board.newRequest'), run: () => openOverlay('request', 'new') },
    { id: 'new-rule', icon: 'plus', label: t('automations.newRule'), run: goTo(routeHref('automations', { rule: 'new' })) },
    ...THEMES.filter((other) => other !== theme).map((other) => ({
      id: `theme-${other}`,
      icon: THEME_ICONS[other],
      label: `${t('app.theme')}: ${t(`app.themes.${other}`)}`,
      run: () => setTheme(other),
    })),
    ...(Object.keys(LANGUAGES) as Language[])
      .filter((code) => code !== i18n.language)
      .map((code) => ({
        id: `language-${code}`,
        icon: 'language' as const,
        label: `${t('app.language')}: ${LANGUAGES[code].name}`,
        run: () => void i18n.changeLanguage(code),
      })),
  ];
  const pages: Command[] = ROUTES.map((route) => ({
    id: route,
    icon: ROUTE_ICONS[route],
    label: t(`nav.${route}`),
    run: goTo(routeHref(route)),
  }));

  const all = requests.data?.data ?? [];
  // "12" can also be part of other numbers and texts; the request with that number comes first.
  const number = Number(searched.replace(/^req-/i, ''));
  const found = searched
    ? all
        .filter(({ id, title, customerName, contactEmail, assignee }) =>
          matchText([requestRef(id), title, customerName, contactEmail, assignee?.name].join(' '), searched),
        )
        .sort((a, b) => Number(b.id === number) - Number(a.id === number))
        .slice(0, MOST_REQUESTS)
    : [...all].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, RECENT_REQUESTS);

  const requestGroup = {
    title: t(searched ? 'search.requests' : 'search.recent'),
    commands: found.map(
      (request): Command => ({
        id: `request-${request.id}`,
        icon: STATUS_STYLES[request.status].icon,
        label: request.title,
        note: `${requestRef(request.id)} · ${request.customerName}`,
        run: () => openOverlay('request', String(request.id)),
      }),
    ),
  };
  const matching = (commands: Command[]) => commands.filter(({ label }) => matchText(label, searched));
  const otherGroups = [
    { title: t('search.actions'), commands: matching(actions) },
    { title: t('search.pages'), commands: matching(pages) },
  ];
  // Until something is typed, the requests are only a suggestion and come last.
  const groups = searched ? [requestGroup, ...otherGroups] : [...otherGroups, requestGroup];
  return { groups: groups.filter(({ commands }) => commands.length), requests };
}
