import { useTranslation } from 'react-i18next';
import type { IntegrationEvent } from '../../api/contracts';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { useRetryDelivery } from './mutations';

/** Retries a failed notification, and opens its attempts in the element with the id `detailsId`. */
export function DeliveryActions({
  event,
  detailsId,
  expanded,
  onToggle,
}: {
  event: IntegrationEvent;
  detailsId: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const retry = useRetryDelivery(event.id);
  return (
    <div className="flex flex-wrap gap-2">
      {event.status === 'failed' && (
        <Button size="sm" variant="primary" icon="refresh" loading={retry.isPending} onClick={() => retry.mutate()}>
          {t(retry.isPending ? 'integrations.retrying' : 'integrations.retry')}
        </Button>
      )}
      <Button size="sm" aria-expanded={expanded} aria-controls={detailsId} onClick={onToggle}>
        {t('integrations.attempts', { count: event.attempts })}
        <Icon
          name="chevron-down"
          className={`size-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </Button>
    </div>
  );
}
