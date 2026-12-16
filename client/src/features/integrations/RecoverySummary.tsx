import { useTranslation } from 'react-i18next';
import type { DashboardMetrics } from '../../api/contracts';
import { Message } from '../../components/ui/Message';

/** What happens next to the notifications that failed, and whether someone has to act. */
export function RecoverySummary({ retryScheduled, finalFailure }: DashboardMetrics['integrations']) {
  const { t } = useTranslation();
  if (!retryScheduled && !finalFailure) return null;
  return (
    <div className="mb-4 space-y-2">
      {finalFailure > 0 && (
        <Message tone="warning">{t('integrations.needsManualRetry', { total: finalFailure })}</Message>
      )}
      {retryScheduled > 0 && (
        <Message tone="info">{t('integrations.willRetry', { total: retryScheduled })}</Message>
      )}
    </div>
  );
}
