import type { ActivityAction } from '../../api/contracts';
import type { IconName } from '../../components/ui/Icon';
import type { Tone } from '../../components/ui/tones';

export const ACTIVITY_STYLES: Record<ActivityAction, { tone: Tone; icon: IconName }> = {
  request_created: { tone: 'info', icon: 'inbox' },
  request_updated: { tone: 'neutral', icon: 'pencil' },
  status_changed: { tone: 'brand', icon: 'refresh' },
  priority_changed: { tone: 'warning', icon: 'flag' },
  assignment_changed: { tone: 'brand', icon: 'user' },
  sla_breached: { tone: 'danger', icon: 'clock' },
  alert_created: { tone: 'warning', icon: 'bell' },
  automation_failed: { tone: 'danger', icon: 'bolt' },
  integration_delivered: { tone: 'success', icon: 'send' },
  integration_failed: { tone: 'danger', icon: 'plug' },
};
