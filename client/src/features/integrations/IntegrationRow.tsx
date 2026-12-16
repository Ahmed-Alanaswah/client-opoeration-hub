import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IntegrationEvent } from '../../api/contracts';
import { Change } from '../../components/ui/Change';
import { CELL } from '../../components/ui/DataTable';
import { Technical } from '../../components/ui/Technical';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { RequestLink } from '../requests/RequestLink';
import { DeliveryActions } from './DeliveryActions';
import { DeliveryAttempts } from './DeliveryAttempts';
import { DeliveryOutcome } from './DeliveryOutcome';

export function IntegrationRow({ event, columns }: { event: IntegrationEvent; columns: number }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const [expanded, setExpanded] = useState(false);
  const { previousStatus, status: newStatus } = event.payload.request;
  const detailsId = `attempts-${event.id}`;

  return (
    <>
      <tr className="transition-colors duration-150 hover:bg-canvas">
        <td className={CELL}>
          <DeliveryOutcome event={event} />
        </td>
        <td className={CELL}>
          <RequestLink id={event.requestId} title={event.requestTitle} />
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
          <DeliveryActions
            event={event}
            detailsId={detailsId}
            expanded={expanded}
            onToggle={() => setExpanded(!expanded)}
          />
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
