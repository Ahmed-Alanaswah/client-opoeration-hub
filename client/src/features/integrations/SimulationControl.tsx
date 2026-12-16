import { useTranslation } from 'react-i18next';
import { SIMULATION_MODES } from '../../api/contracts';
import { QueryError } from '../../components/ui/QueryError';
import { useSetSimulation } from './mutations';
import { useSimulation } from './queries';

export function SimulationControl() {
  const { t } = useTranslation();
  const simulation = useSimulation();
  const change = useSetSimulation();
  const mode = change.isPending ? change.variables : simulation.data?.mode;

  return (
    <fieldset className="mb-6 rounded-lg border border-slate-300 bg-white px-4 pt-1 pb-4" disabled={change.isPending}>
      <legend className="px-1 text-sm font-semibold">{t('simulation.title')}</legend>
      <p className="mb-3 text-sm text-slate-600">
        {t('simulation.hint')}
      </p>
      {!simulation.data && <QueryError query={simulation} />}
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {SIMULATION_MODES.map((key) => (
          <label key={key} className="flex items-center gap-2">
            <input
              type="radio"
              name="simulation"
              className="accent-teal-800"
              checked={mode === key}
              onChange={() => change.mutate(key)}
            />
            {t(`simulation.${key}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
