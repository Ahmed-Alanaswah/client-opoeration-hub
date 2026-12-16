import { useTranslation } from 'react-i18next';
import type { ClientRequest } from './api';
import { LANGUAGES, type Language } from './i18n';

/** Assumption A8 in docs/discovery.md: open requests older than this are flagged. */
const ATTENTION_AFTER_HOURS = 48;

export function useFormatDateTime() {
  const { i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(LANGUAGES[i18n.language as Language].dateLocale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return (iso: string) => format.format(new Date(iso));
}

export const requestRef = (id: number) => `REQ-${String(id).padStart(4, '0')}`;

/** Days a request has been open, or null when it is recent or completed. */
export function overdueDays(request: ClientRequest): number | null {
  if (request.status === 'completed') return null;
  const hours = (Date.now() - Date.parse(request.createdAt)) / 3_600_000;
  return hours >= ATTENTION_AFTER_HOURS ? Math.floor(hours / 24) : null;
}
