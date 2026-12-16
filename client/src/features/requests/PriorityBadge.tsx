import { useTranslation } from 'react-i18next';
import type { Priority } from '../../api/contracts';

const PRIORITY_STYLES: Record<Priority, string> = {
  high: 'bg-red-700 text-white',
  medium: 'bg-slate-200 text-slate-800',
  low: 'border border-slate-300 text-slate-600',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { t } = useTranslation();
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}>
      {t(`priority.${priority}`)}
    </span>
  );
}
