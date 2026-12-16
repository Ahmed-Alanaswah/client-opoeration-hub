import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Navigation } from './Navigation';

export function Header() {
  const { t } = useTranslation();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
        <h1 className="py-3 font-semibold">{t('app.title')}</h1>
        <Navigation />
        <LanguageSwitcher />
      </div>
    </header>
  );
}
