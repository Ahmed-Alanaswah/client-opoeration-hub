import { useTranslation } from 'react-i18next';
import { IconButton } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { Technical } from '../ui/Technical';
import { MARK_TONE, type Tone } from '../ui/tones';
import type { Notice } from './notice';

const STYLES: Record<Notice['tone'], { tone: Tone; icon: IconName; edge: string }> = {
  success: { tone: 'success', icon: 'check-circle', edge: 'border-s-success-solid' },
  warning: { tone: 'warning', icon: 'warning', edge: 'border-s-warning-solid' },
  error: { tone: 'danger', icon: 'x-circle', edge: 'border-s-danger-solid' },
};

export function NoticeBanner({
  notice,
  open,
  onDismiss,
  onExited,
}: {
  notice: Notice;
  open: boolean;
  onDismiss: () => void;
  onExited: () => void;
}) {
  const { t } = useTranslation();
  const { tone, icon, edge } = STYLES[notice.tone];
  return (
    <div
      data-open={open}
      onTransitionEnd={(event) => !open && event.target === event.currentTarget && onExited()}
      className={`flex animate-enter items-start gap-3 rounded-control border border-s-4 border-line bg-surface py-2 ps-4 pe-2 text-sm shadow-overlay transition-[opacity,translate] duration-150 data-[open=false]:translate-y-2 data-[open=false]:opacity-0 ${edge}`}
    >
      <Icon name={icon} className={`mt-2 size-5 ${MARK_TONE[tone]}`} />
      <div className="min-w-0 flex-1 py-2 wrap-anywhere">
        <p>
          {t(`notice.${notice.message}`, { ref: notice.ref, name: notice.name })}
          {notice.error && ` ${t(`errors.${notice.error}`)}`}
        </p>
        {notice.detail && (
          <p className="mt-0.5 text-muted">
            <Technical>{notice.detail}</Technical>
          </p>
        )}
      </div>
      <IconButton icon="close" label={t('common.dismiss')} onClick={onDismiss} />
    </div>
  );
}
