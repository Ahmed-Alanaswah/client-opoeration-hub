import { useTranslation } from 'react-i18next';
import { SIMULATION_MODES, type SimulationMode } from '../../api/contracts';
import { CARD } from '../../components/ui/Card';
import { ChoiceCards } from '../../components/ui/ChoiceCards';
import type { IconName } from '../../components/ui/Icon';
import { QueryError } from '../../components/ui/QueryError';
import { useSetSimulation } from './mutations';
import { useSimulation } from './queries';

const ICONS: Record<SimulationMode, IconName> = { success: 'check-circle', failure: 'x-circle', timeout: 'clock' };

export function SimulationControl() {
  const { t } = useTranslation();
  const simulation = useSimulation();
  const change = useSetSimulation();

  return (
    <div className={`mb-6 p-4 sm:p-5 ${CARD}`}>
      {!simulation.data && <QueryError query={simulation} />}
      <ChoiceCards
        name="simulation"
        legend={
          <>
            <span className="font-semibold">{t('simulation.title')}</span>
            <span className="mt-0.5 mb-1 block font-normal text-muted">{t('simulation.hint')}</span>
          </>
        }
        columns="sm:grid-cols-3"
        value={change.isPending ? change.variables : simulation.data?.mode}
        disabled={change.isPending}
        onChange={(mode) => change.mutate(mode)}
        options={SIMULATION_MODES.map((value) => ({ value, label: t(`simulation.${value}`), icon: ICONS[value] }))}
      />
    </div>
  );
}
