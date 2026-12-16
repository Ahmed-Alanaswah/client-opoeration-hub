import { useTranslation } from 'react-i18next';
import type { ActivityEntry } from '../../api/contracts';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { ActivityDetails } from './ActivityDetails';

export function ActivityList({ entries, showRequest = false }: { entries: ActivityEntry[]; showRequest?: boolean }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  if (!entries.length) {
    return <p className="py-8 text-center text-sm text-slate-600">{t('activity.empty')}</p>;
  }
  return (
    <ol className="divide-y divide-slate-200 text-sm">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className={showRequest ? 'grid gap-x-6 px-4 py-3 md:grid-cols-[10rem_16rem_1fr_1fr]' : 'py-2.5'}
        >
          <time dateTime={entry.createdAt} className="text-slate-600 tabular-nums">
            {formatDateTime(entry.createdAt)}
          </time>
          <p className={`font-medium ${entry.action === 'integration_failed' ? 'text-red-700' : ''}`}>
            {t(`activity.actions.${entry.action}`)}
          </p>
          {showRequest && (
            <p className="wrap-anywhere">
              <bdi className="text-slate-600">{requestRef(entry.requestId)}</bdi> <bdi>{entry.requestTitle}</bdi>
            </p>
          )}
          <div className="wrap-anywhere text-slate-700">
            <ActivityDetails {...entry} />
          </div>
        </li>
      ))}
    </ol>
  );
}
