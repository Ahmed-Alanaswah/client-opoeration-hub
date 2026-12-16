import { useTranslation } from 'react-i18next';
import type { Alert } from '../../api/contracts';
import { ButtonLink } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { SOFT_TONE } from '../../components/ui/tones';
import { routeHref } from '../../hooks/useCurrentRoute';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';

export function AlertList({ alerts }: { alerts: Alert[] }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  if (!alerts.length) {
    return (
      <EmptyState
        icon="bell"
        text={t('dashboard.noAlerts')}
        action={
          <ButtonLink size="sm" href={routeHref('automations')}>
            {t('dashboard.openAutomations')}
          </ButtonLink>
        }
      />
    );
  }
  return (
    // Focusable so that the keyboard can scroll it.
    <ul tabIndex={0} aria-labelledby="alerts" className="-me-2 max-h-64 space-y-3.5 overflow-y-auto pe-2 text-sm">
      {alerts.map((alert) => (
        <li key={alert.id} className="flex gap-3">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full border ${SOFT_TONE.warning}`}>
            <Icon name="bell" />
          </span>
          <div className="min-w-0">
            <p className="font-medium wrap-anywhere">
              <bdi>{alert.requestTitle}</bdi>
            </p>
            <p className="wrap-anywhere text-muted">
              <bdi>{requestRef(alert.requestId)}</bdi> · {t(`automations.trigger.${alert.trigger}`)}
            </p>
            <p className="text-xs text-muted">
              <time dateTime={alert.createdAt}>{formatDateTime(alert.createdAt)}</time> · <bdi>{alert.ruleName}</bdi>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
