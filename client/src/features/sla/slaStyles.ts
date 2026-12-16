import type { SlaStatus } from '../../api/contracts';
import type { IconName } from '../../components/ui/Icon';
import type { Tone } from '../../components/ui/tones';

export const SLA_STYLES: Record<SlaStatus, { tone: Tone; icon: IconName }> = {
  on_track: { tone: 'success', icon: 'clock' },
  due_soon: { tone: 'warning', icon: 'bell' },
  breached: { tone: 'danger', icon: 'warning' },
  met: { tone: 'success', icon: 'check-circle' },
  missed: { tone: 'danger', icon: 'flag' },
};
