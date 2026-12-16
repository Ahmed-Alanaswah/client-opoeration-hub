import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';

/** "from → to" in reading order. Each side is isolated so mixed scripts cannot reorder it. */
export function Change({ from, to }: { from: string; to: string }) {
  const { t } = useTranslation();
  return (
    <span className="relative">
      <bdi className="text-muted">{from}</bdi>
      <Icon name="arrow-right" className="mx-1.5 inline size-3.5 text-muted" />
      <span className="sr-only">{t('common.changedTo')}</span>
      <bdi className="font-medium">{to}</bdi>
    </span>
  );
}
