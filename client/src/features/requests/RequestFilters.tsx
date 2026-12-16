import { useTranslation } from 'react-i18next';
import { PRIORITIES, SLA_STATUSES, STATUSES, type TeamMember } from '../../api/contracts';
import { Button } from '../../components/ui/Button';
import { CARD } from '../../components/ui/Card';
import { FilterSelect } from '../../components/ui/FilterSelect';
import type { RequestFilterValues } from './queries';

export function RequestFilters({
  filters,
  team,
  onChange,
}: {
  filters: RequestFilterValues;
  team: TeamMember[];
  onChange: (filters: RequestFilterValues) => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="search" aria-label={t('board.filters')} className={`mb-5 flex flex-wrap items-end gap-3 p-3.5 ${CARD}`}>
      <FilterSelect
        label={t('fields.status')}
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
        options={[
          { value: 'open', label: t('board.allOpen') },
          ...STATUSES.map((value) => ({ value, label: t(`status.${value}`) })),
        ]}
      />
      <FilterSelect
        label={t('fields.priority')}
        value={filters.priority}
        onChange={(priority) => onChange({ ...filters, priority })}
        options={PRIORITIES.map((value) => ({ value, label: t(`priority.${value}`) }))}
      />
      <FilterSelect
        label={t('sla.label')}
        value={filters.sla}
        onChange={(sla) => onChange({ ...filters, sla })}
        options={SLA_STATUSES.map((value) => ({ value, label: t(`sla.status.${value}`) }))}
      />
      <FilterSelect
        label={t('fields.assigneeId')}
        value={filters.assignee}
        onChange={(assignee) => onChange({ ...filters, assignee })}
        options={[
          { value: 'unassigned', label: t('common.unassigned') },
          ...team.map(({ id, name }) => ({ value: String(id), label: name })),
        ]}
      />
      {Object.values(filters).some(Boolean) && (
        <Button
          variant="ghost"
          icon="close"
          onClick={() => onChange({ status: '', priority: '', sla: '', assignee: '' })}
        >
          {t('board.clearFilters')}
        </Button>
      )}
    </div>
  );
}
