import { useTranslation } from 'react-i18next';
import type { IntegrationEvent, IntegrationStatus } from '../../api/contracts';
import { Badge } from '../../components/ui/Badge';
import type { IconName } from '../../components/ui/Icon';
import type { Tone } from '../../components/ui/tones';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';

const STATUS_STYLES: Record<IntegrationStatus, { tone: Tone; icon: IconName }> = {
  pending: { tone: 'warning', icon: 'clock' },
  delivered: { tone: 'success', icon: 'check-circle' },
  failed: { tone: 'danger', icon: 'x-circle' },
};

/** Whether a notification arrived and, if not, what happens next. */
export function DeliveryOutcome({ event }: { event: IntegrationEvent }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  return (
    <>
      <Badge {...STATUS_STYLES[event.status]}>{t(`integrations.status.${event.status}`)}</Badge>
      {event.nextAttemptAt && (
        <p className="mt-1.5 text-muted">
          {t('integrations.nextAttempt', { time: formatDateTime(event.nextAttemptAt) })}
        </p>
      )}
      {event.finalFailure && <p className="mt-1.5 text-muted">{t('integrations.finalFailure')}</p>}
    </>
  );
}
