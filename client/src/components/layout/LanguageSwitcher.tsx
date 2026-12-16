import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('app.language')}
      className="grid grid-cols-2 gap-1 rounded-control bg-brand-800 p-1 text-sm"
    >
      {Object.entries(LANGUAGES).map(([code, { name }]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={i18n.language === code}
          onClick={() => i18n.changeLanguage(code)}
          className="rounded-md px-2.5 py-1 text-brand-100 transition-colors duration-150 hover:text-white focus-visible:outline-brand-200 aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-brand-900"
        >
          {name}
        </button>
      ))}
    </div>
  );
}
