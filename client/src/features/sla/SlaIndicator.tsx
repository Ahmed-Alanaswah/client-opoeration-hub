import { useTranslation } from 'react-i18next';
import type { RequestSla } from '../../api/contracts';
import { Icon } from '../../components/ui/Icon';
import { SOFT_TONE } from '../../components/ui/tones';
import { useFormatDuration } from '../../hooks/useFormatDuration';
import { SLA_STYLES } from './slaStyles';

/** SLA status in words, with the time left or overdue as measured by the server. */
export function SlaIndicator({ sla, now }: { sla: RequestSla; now: string }) {
  const { t } = useTranslation();
  const formatDuration = useFormatDuration();
  const { tone, icon } = SLA_STYLES[sla.status];
  const time = formatDuration(Math.abs(Date.parse(sla.dueAt) - Date.parse(now)) / 1000);
  return (
    <p
      className={`flex items-start gap-1.5 rounded-control border px-2 py-1.5 text-xs font-medium transition-colors duration-200 ${SOFT_TONE[tone]}`}
    >
      <Icon name={icon} className="size-4" />
      {t(`sla.indicator.${sla.status}`, { time })}
    </p>
  );
}
