import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n';

export function LanguageSwitcher() {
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
