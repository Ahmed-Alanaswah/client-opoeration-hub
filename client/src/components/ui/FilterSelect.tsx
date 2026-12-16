import { useTranslation } from 'react-i18next';
import { Select } from './Controls';

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const { t } = useTranslation();
  return (
    <label className="min-w-0 flex-1 basis-36 text-xs font-medium text-muted sm:max-w-56">
      <span className="mb-1 block">{label}</span>
      <Select dense value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('common.all')}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  );
}
