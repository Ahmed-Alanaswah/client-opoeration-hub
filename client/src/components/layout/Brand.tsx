import { useTranslation } from 'react-i18next';

/** Three channels meeting in one place. The same mark is in public/favicon.svg. */
export function Brand() {
  const { t } = useTranslation();
  return (
    <p className="flex min-w-0 items-center gap-3">
      <svg aria-hidden viewBox="0 0 32 32" className="size-9 shrink-0 rtl:-scale-x-100">
        <rect width="32" height="32" rx="8" className="fill-brand-600" />
        <path
          d="M7 9.5h4.5L16 14M7 22.5h4.5L16 18M25 16h-5"
          className="fill-none stroke-brand-100"
          strokeWidth={2.25}
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3.5" className="fill-white" />
      </svg>
      <span className="min-w-0 leading-tight">
        <span className="block font-semibold text-white">{t('app.title')}</span>
        <span className="block text-xs text-brand-200">{t('app.tagline')}</span>
      </span>
    </p>
  );
}
