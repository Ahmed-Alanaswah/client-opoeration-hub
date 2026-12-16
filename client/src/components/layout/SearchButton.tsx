import { useTranslation } from 'react-i18next';
import { Icon } from '../ui/Icon';

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

/** Opens the command palette. It looks like a field because that is what it leads to. */
export function SearchButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={t('search.title')}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-control border border-brand-800 bg-brand-800/50 px-3 py-2 text-sm text-brand-200 transition-colors duration-150 hover:bg-brand-800 hover:text-white focus-visible:outline-brand-200"
    >
      <Icon name="search" className="size-4.5" />
      {t('search.button')}
      <kbd dir="ltr" className="ms-auto rounded border border-brand-200/30 px-1.5 py-0.5 font-sans text-xs">
        {SHORTCUT}
      </kbd>
    </button>
  );
}
