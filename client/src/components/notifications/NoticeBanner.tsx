import { useTranslation } from 'react-i18next';
import { Technical } from '../ui/Technical';
import type { Notice } from './notice';

const NOTICE_STYLES = {
  success: 'border-teal-700 bg-teal-50 text-teal-950',
  warning: 'border-amber-600 bg-amber-50 text-amber-950',
  error: 'border-red-600 bg-red-50 text-red-950',
};

export function NoticeBanner({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <div
      className={`flex items-start gap-4 rounded-md border px-4 py-3 text-sm shadow-lg ${NOTICE_STYLES[notice.tone]}`}
    >
      <div>
        <p>
          {t(`notice.${notice.message}`, { ref: notice.ref })}
          {notice.error && ` ${t(`errors.${notice.error}`)}`}
        </p>
        {notice.detail && (
          <p>
            <Technical>{notice.detail}</Technical>
          </p>
        )}
      </div>
      <button type="button" className="font-medium underline" onClick={onDismiss}>
        {t('common.dismiss')}
      </button>
    </div>
  );
}
