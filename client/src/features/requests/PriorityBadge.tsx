import { useTranslation } from 'react-i18next';
import type { Priority } from '../../api/contracts';
import { Badge } from '../../components/ui/Badge';
import { PRIORITY_STYLES } from './statusStyles';

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { t } = useTranslation();
  return <Badge {...PRIORITY_STYLES[priority]}>{t(`priority.${priority}`)}</Badge>;
}
