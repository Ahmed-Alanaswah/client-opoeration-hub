import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EXECUTION_RESULTS, type AutomationRule, type ExecutionResult } from '../../api/contracts';
import { Badge } from '../../components/ui/Badge';
import { CARD } from '../../components/ui/Card';
import { CELL, DataTable } from '../../components/ui/DataTable';
import { EmptyState } from '../../components/ui/EmptyState';
import { FilterSelect } from '../../components/ui/FilterSelect';
import type { IconName } from '../../components/ui/Icon';
import { QueryState } from '../../components/ui/QueryState';
import { Technical } from '../../components/ui/Technical';
import type { Tone } from '../../components/ui/tones';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { useAutomationExecutions } from './queries';

const RESULT_STYLES: Record<ExecutionResult, { tone: Tone; icon: IconName }> = {
  success: { tone: 'success', icon: 'check' },
  skipped: { tone: 'neutral', icon: 'skip' },
  failed: { tone: 'danger', icon: 'x-circle' },
};

export function ExecutionHistory({ rules }: { rules: AutomationRule[] }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const [filters, setFilters] = useState({ ruleId: '', result: '' });
  const executions = useAutomationExecutions(filters);

  return (
    <section aria-labelledby="execution-history" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="execution-history" className="text-lg font-semibold">
            {t('automations.history')}
          </h2>
          <p className="text-sm text-muted">{t('automations.historySubtitle')}</p>
        </div>
        <div className="flex w-full gap-3 sm:w-96">
          <FilterSelect
            label={t('automations.rule')}
            value={filters.ruleId}
            onChange={(ruleId) => setFilters({ ...filters, ruleId })}
            options={rules.map(({ id, name }) => ({ value: String(id), label: name }))}
          />
          <FilterSelect
            label={t('automations.resultLabel')}
            value={filters.result}
            onChange={(result) => setFilters({ ...filters, result })}
            options={EXECUTION_RESULTS.map((value) => ({ value, label: t(`automations.result.${value}`) }))}
          />
        </div>
      </div>
      <QueryState query={executions}>
        {(data) =>
          data.length ? (
            <DataTable
              label={t('automations.history')}
              headings={[
                t('automations.resultLabel'),
                t('automations.rule'),
                t('automations.actionLabel'),
                t('integrations.request'),
                t('automations.time'),
              ]}
            >
              {data.map((execution) => (
                <tr key={execution.id} className="transition-colors duration-150 hover:bg-canvas">
                  <td className={CELL}>
                    <Badge {...RESULT_STYLES[execution.result]}>{t(`automations.result.${execution.result}`)}</Badge>
                    {execution.reason && (
                      <p className="mt-1 text-muted">{t(`automations.reason.${execution.reason}`)}</p>
                    )}
                    {execution.error && (
                      <p className="mt-1 text-muted">
                        <Technical>{execution.error}</Technical>
                      </p>
                    )}
                  </td>
                  <td className={`wrap-anywhere ${CELL}`}>
                    <bdi className="font-medium">{execution.ruleName}</bdi>
                    <p className="text-muted">{t(`automations.trigger.${execution.trigger}`)}</p>
                  </td>
                  <td className={CELL}>{t(`automations.action.${execution.action}`)}</td>
                  <td className={`wrap-anywhere ${CELL}`}>
                    <bdi className="text-muted">{requestRef(execution.requestId)}</bdi>{' '}
                    <bdi>{execution.requestTitle}</bdi>
                  </td>
                  <td className={`whitespace-nowrap text-muted tabular-nums ${CELL}`}>
                    {formatDateTime(execution.executedAt)}
                  </td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <div className={CARD}>
              <EmptyState icon="history" text={t('automations.historyEmpty')} />
            </div>
          )
        }
      </QueryState>
    </section>
  );
}
