import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IntegrationEvent, IntegrationStatus } from '../../api/contracts';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Change } from '../../components/ui/Change';
import { CELL } from '../../components/ui/DataTable';
import { Icon, type IconName } from '../../components/ui/Icon';
import { Technical } from '../../components/ui/Technical';
import type { Tone } from '../../components/ui/tones';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { DeliveryAttempts } from './DeliveryAttempts';
import { useRetryDelivery } from './mutations';

const STATUS_STYLES: Record<IntegrationStatus, { tone: Tone; icon: IconName }> = {
  pending: { tone: 'warning', icon: 'clock' },
  delivered: { tone: 'success', icon: 'check-circle' },
  failed: { tone: 'danger', icon: 'x-circle' },
};

export function IntegrationRow({ event, columns }: { event: IntegrationEvent; columns: number }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const retry = useRetryDelivery(event.id);
  const [expanded, setExpanded] = useState(false);
  const { previousStatus, status: newStatus } = event.payload.request;
  const detailsId = `attempts-${event.id}`;

  return (
    <>
      <tr className="transition-colors duration-150 hover:bg-canvas">
        <td className={CELL}>
          <Badge {...STATUS_STYLES[event.status]}>{t(`integrations.status.${event.status}`)}</Badge>
          {event.nextAttemptAt && (
            <p className="mt-1.5 text-muted">
              {t('integrations.nextAttempt', { time: formatDateTime(event.nextAttemptAt) })}
            </p>
          )}
          {event.finalFailure && <p className="mt-1.5 text-muted">{t('integrations.finalFailure')}</p>}
        </td>
        <td className={`wrap-anywhere ${CELL}`}>
          <bdi className="text-muted">{requestRef(event.requestId)}</bdi> <bdi>{event.requestTitle}</bdi>
        </td>
        <td className={CELL}>
          <Change from={t(`status.${previousStatus}`)} to={t(`status.${newStatus}`)} />
        </td>
        <td className={`whitespace-nowrap text-muted tabular-nums ${CELL}`}>
          {event.lastAttemptAt ? formatDateTime(event.lastAttemptAt) : t('integrations.noAttempt')}
        </td>
        <td className={CELL}>
          <Technical>{event.lastError ?? (event.responseStatus && `HTTP ${event.responseStatus}`)}</Technical>
        </td>
        <td className={CELL}>
          <div className="flex flex-wrap gap-2">
            {event.status === 'failed' && (
              <Button
                size="sm"
                variant="primary"
                icon="refresh"
                loading={retry.isPending}
                onClick={() => retry.mutate()}
              >
                {t(retry.isPending ? 'integrations.retrying' : 'integrations.retry')}
              </Button>
            )}
            <Button
              size="sm"
              aria-expanded={expanded}
              aria-controls={detailsId}
              onClick={() => setExpanded(!expanded)}
            >
              {t('integrations.attempts', { count: event.attempts })}
              <Icon
                name="chevron-down"
                className={`size-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              />
            </Button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr id={detailsId}>
          <td colSpan={columns} className="bg-canvas px-4 py-4">
            <DeliveryAttempts event={event} />
          </td>
        </tr>
      )}
    </>
  );
}
