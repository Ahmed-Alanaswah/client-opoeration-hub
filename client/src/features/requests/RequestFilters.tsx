import { useTranslation } from 'react-i18next';
import { PRIORITIES, STATUSES } from '../../api/contracts';
import { FilterSelect } from '../../components/ui/FilterSelect';
import type { RequestFilterValues } from './queries';

export function RequestFilters({
  filters,
  onChange,
}: {
  filters: RequestFilterValues;
  onChange: (filters: RequestFilterValues) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <FilterSelect
        label={t('fields.status')}
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
        options={STATUSES.map((value) => ({ value, label: t(`status.${value}`) }))}
      />
      <FilterSelect
        label={t('fields.priority')}
        value={filters.priority}
        onChange={(priority) => onChange({ ...filters, priority })}
        options={PRIORITIES.map((value) => ({ value, label: t(`priority.${value}`) }))}
      />
      {(filters.status || filters.priority) && (
        <button
          type="button"
          className="text-sm font-medium text-teal-800 underline"
          onClick={() => onChange({ status: '', priority: '' })}
        >
          {t('board.clearFilters')}
        </button>
      )}
    </>
  );
}
