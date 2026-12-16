import { useTranslation } from 'react-i18next';
import { LANGUAGES, type Language } from '../i18n';

export function useFormatDateTime() {
  const { i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(LANGUAGES[i18n.language as Language].dateLocale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return (iso: string) => format.format(new Date(iso));
}
