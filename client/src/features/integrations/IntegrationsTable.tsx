import { useTranslation } from 'react-i18next';
import type { IntegrationEvent, IntegrationStatus } from '../../api/contracts';
import { Change } from '../../components/ui/Change';
import { Technical } from '../../components/ui/Technical';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';

const STATUS_STYLES: Record<IntegrationStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  delivered: 'bg-teal-100 text-teal-900',
  failed: 'bg-red-100 text-red-900',
};

export function IntegrationsTable({ events, filtered }: { events: IntegrationEvent[]; filtered: boolean }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      {events.length ? (
        <table className="w-full min-w-3xl text-sm">
          <thead className="border-b border-slate-200 text-slate-600">
            <tr>
              {(['outcome', 'request', 'statusChange', 'lastAttempt', 'details'] as const).map((heading) => (
                <th key={heading} scope="col" className="px-4 py-2.5 text-start font-medium">
                  {t(`integrations.${heading}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {events.map((event) => {
              const { previousStatus, status: newStatus } = event.payload.request;
              return (
                <tr key={event.id} className="align-top">
                  <td className="px-4 py-3">
                    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_STYLES[event.status]}`}>
                      {t(`integrations.status.${event.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 wrap-anywhere">
                    <bdi className="text-slate-600">{requestRef(event.requestId)}</bdi>{' '}
                    <bdi>{event.requestTitle}</bdi>
                  </td>
                  <td className="px-4 py-3">
                    <Change from={t(`status.${previousStatus}`)} to={t(`status.${newStatus}`)} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                    {event.lastAttemptAt ? formatDateTime(event.lastAttemptAt) : t('integrations.noAttempt')}
                  </td>
                  <td className="px-4 py-3">
                    <Technical>
                      {event.lastError ?? (event.responseStatus && `HTTP ${event.responseStatus}`)}
                    </Technical>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="py-8 text-center text-sm text-slate-600">
          {t(filtered ? 'integrations.emptyFiltered' : 'integrations.empty')}
        </p>
      )}
    </div>
  );
}
