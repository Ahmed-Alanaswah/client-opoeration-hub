import { useTranslation } from 'react-i18next';
import type { DeliveryAttempt, IntegrationEvent } from '../../api/contracts';
import { Icon, type IconName } from '../../components/ui/Icon';
import { QueryState } from '../../components/ui/QueryState';
import { RowsSkeleton } from '../../components/ui/Skeleton';
import { Technical } from '../../components/ui/Technical';
import { SOFT_TONE, type Tone } from '../../components/ui/tones';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { useDeliveryAttempts } from './queries';

const OUTCOME_STYLES: Record<DeliveryAttempt['outcome'], { tone: Tone; icon: IconName }> = {
  in_progress: { tone: 'info', icon: 'send' },
  delivered: { tone: 'success', icon: 'check' },
  failed: { tone: 'danger', icon: 'close' },
  abandoned: { tone: 'warning', icon: 'warning' },
};

export function DeliveryAttempts({ event }: { event: IntegrationEvent }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime({ dateStyle: 'medium', timeStyle: 'medium' });
  const attempts = useDeliveryAttempts(event.id, event.attempts);
  return (
    <QueryState query={attempts} skeleton={<RowsSkeleton count={1} framed={false} />}>
      {(data) => (
        <div className="animate-enter">
          {data.length ? (
            <ol className="flex flex-wrap gap-3">
              {data.map((attempt) => {
                const { tone, icon } = OUTCOME_STYLES[attempt.outcome];
                return (
                  <li
                    key={attempt.attempt}
                    className="flex min-w-56 gap-3 rounded-control border border-line bg-surface p-3"
                  >
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full border ${SOFT_TONE[tone]}`}>
                      <Icon name={icon} />
                    </span>
                    <div>
                      <p className="font-medium">
                        {attempt.attempt}. {t(`integrations.attemptOutcome.${attempt.outcome}`)}
                      </p>
                      <p className="text-muted">{t(`integrations.attemptSource.${attempt.source}`)}</p>
                      <time dateTime={attempt.startedAt} className="block text-xs text-muted tabular-nums">
                        {formatDateTime(attempt.startedAt)}
                      </time>
                      <p className="mt-1 text-xs">
                        <Technical>
                          {attempt.error ?? (attempt.responseStatus && `HTTP ${attempt.responseStatus}`)}
                        </Technical>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-muted">{t('integrations.noAttempt')}</p>
          )}
          <p className="mt-3 text-xs text-muted">
            {t('integrations.eventId')}: <Technical>{event.eventId}</Technical>
          </p>
        </div>
      )}
    </QueryState>
  );
}
