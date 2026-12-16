import { useTranslation } from 'react-i18next';
import type { ActivityEntry } from '../../api/contracts';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { SOFT_TONE } from '../../components/ui/tones';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { ActivityDetails } from './ActivityDetails';
import { ACTIVITY_STYLES } from './activityStyles';

/** A timeline, newest first. Entries of one request leave out which request they belong to. */
export function ActivityList({
  entries,
  showRequest = false,
  timeOnly = false,
}: {
  entries: ActivityEntry[];
  showRequest?: boolean;
  timeOnly?: boolean;
}) {
  const { t } = useTranslation();
  const formatTime = useFormatDateTime(timeOnly ? { timeStyle: 'short' } : undefined);
  if (!entries.length) return <EmptyState icon="pulse" text={t('activity.empty')} />;
  return (
    <ol className="text-sm">
      {entries.map((entry) => {
        const { tone, icon } = ACTIVITY_STYLES[entry.action];
        return (
          <li key={entry.id} className="group/entry flex gap-3.5">
            <div aria-hidden className="flex flex-col items-center">
              <span className={`grid size-8 shrink-0 place-items-center rounded-full border ${SOFT_TONE[tone]}`}>
                <Icon name={icon} />
              </span>
              <span className="w-px flex-1 bg-line group-last/entry:hidden" />
            </div>
            <div className="min-w-0 flex-1 pt-1 pb-5 group-last/entry:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className={`font-semibold ${tone === 'danger' ? 'text-danger-ink' : ''}`}>
                  {t(`activity.actions.${entry.action}`)}
                </p>
                <time dateTime={entry.createdAt} className="text-xs text-muted tabular-nums">
                  {formatTime(entry.createdAt)}
                </time>
              </div>
              {showRequest && (
                <p className="wrap-anywhere text-muted">
                  <bdi>{requestRef(entry.requestId)}</bdi> · <bdi>{entry.requestTitle}</bdi>
                </p>
              )}
              <div className="mt-0.5 wrap-anywhere">
                <ActivityDetails {...entry} />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
