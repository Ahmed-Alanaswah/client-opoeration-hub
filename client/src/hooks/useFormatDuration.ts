import { useTranslation } from 'react-i18next';
import { LANGUAGES, type Language } from '../i18n';

const UNITS = [
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
] as const;

/** Formats a length of time with its two largest units, such as "3 days, 4 hours". */
export function useFormatDuration() {
  const { t, i18n } = useTranslation();
  const locale = LANGUAGES[i18n.language as Language].dateLocale;
  return (seconds: number) => {
    let rest = Math.floor(seconds);
    const parts: string[] = [];
    for (const [unit, size] of UNITS) {
      const value = Math.floor(rest / size);
      rest -= value * size;
      if (value > 0) {
        parts.push(new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value));
      }
    }
    if (!parts.length) return t('common.underMinute');
    return new Intl.ListFormat(locale, { type: 'unit', style: 'short' }).format(parts.slice(0, 2));
  };
}
