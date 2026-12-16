import { useTranslation } from 'react-i18next';
import { LANGUAGES, type Language } from '../i18n';

const DATE_TIME: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };

export function useFormatDateTime(options = DATE_TIME) {
  const { i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(LANGUAGES[i18n.language as Language].dateLocale, options);
  return (iso: string) => format.format(new Date(iso));
}
