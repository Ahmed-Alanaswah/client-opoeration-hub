import type { ActionType, Trigger } from '../../api/contracts';
import type { IconName } from '../../components/ui/Icon';

export const TRIGGER_ICONS: Record<Trigger, IconName> = {
  request_created: 'inbox',
  request_status_changed: 'refresh',
  sla_breached: 'clock',
};

export const ACTION_ICONS: Record<ActionType, IconName> = {
  smart_assign: 'balance',
  assign_member: 'user-plus',
  escalate_priority: 'high',
  create_alert: 'bell',
};
