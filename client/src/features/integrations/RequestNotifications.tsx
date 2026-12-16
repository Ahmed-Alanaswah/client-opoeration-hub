import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IntegrationEvent } from '../../api/contracts';
import { Change } from '../../components/ui/Change';
import { QueryState } from '../../components/ui/QueryState';
import { RowsSkeleton } from '../../components/ui/Skeleton';
import { Technical } from '../../components/ui/Technical';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { DeliveryActions } from './DeliveryActions';
import { DeliveryAttempts } from './DeliveryAttempts';
import { DeliveryOutcome } from './DeliveryOutcome';
import { LATEST_EVENTS, useLatestIntegrationEvents } from './queries';

/** What the external system was told about one request. */
export function RequestNotifications({ requestId }: { requestId: number }) {
  const { t } = useTranslation();
  const events = useLatestIntegrationEvents();
  return (
    <QueryState query={events} skeleton={<RowsSkeleton count={1} framed={false} />}>
      {(latest) => {
        const own = latest.filter((event) => event.requestId === requestId);
        return (
          <>
            {own.length ? (
              <ul className="space-y-3">
                {own.map((event) => (
                  <Notification key={event.id} event={event} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t('details.noNotifications')}</p>
            )}
            {latest.length === LATEST_EVENTS && (
              <p className="mt-3 text-xs text-muted">{t('details.latestOnly', { total: LATEST_EVENTS })}</p>
            )}
          </>
        );
      }}
    </QueryState>
  );
}

function Notification({ event }: { event: IntegrationEvent }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const [expanded, setExpanded] = useState(false);
  const { previousStatus, status } = event.payload.request;
  const detailsId = `request-attempts-${event.id}`;
  return (
    <li className="rounded-control border border-line p-3.5 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <DeliveryOutcome event={event} />
          <div className="mt-2">
            <Change from={t(`status.${previousStatus}`)} to={t(`status.${status}`)} />
          </div>
          <time dateTime={event.createdAt} className="text-xs text-muted tabular-nums">
            {formatDateTime(event.createdAt)}
          </time>
          {event.lastError && (
            <p className="mt-1 text-xs">
              <Technical>{event.lastError}</Technical>
            </p>
          )}
        </div>
        <DeliveryActions
          event={event}
          detailsId={detailsId}
          expanded={expanded}
          onToggle={() => setExpanded(!expanded)}
        />
      </div>
      {expanded && (
        <div id={detailsId} className="mt-3 border-t border-line pt-3">
          <DeliveryAttempts event={event} />
        </div>
      )}
    </li>
  );
}
