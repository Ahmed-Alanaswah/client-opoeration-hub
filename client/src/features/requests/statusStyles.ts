import type { Priority, Status } from '../../api/contracts';
import type { IconName } from '../../components/ui/Icon';
import type { Tone } from '../../components/ui/tones';

interface Style {
  tone: Tone;
  icon: IconName;
}

export const STATUS_STYLES: Record<Status, Style> = {
  new: { tone: 'info', icon: 'circle' },
  in_progress: { tone: 'brand', icon: 'play' },
  waiting_for_customer: { tone: 'hold', icon: 'pause' },
  completed: { tone: 'success', icon: 'check-circle' },
};

export const PRIORITY_STYLES: Record<Priority, Style> = {
  high: { tone: 'danger', icon: 'high' },
  medium: { tone: 'warning', icon: 'equal' },
  low: { tone: 'neutral', icon: 'chevron-down' },
};
