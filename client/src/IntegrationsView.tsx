import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, errorCode, INTEGRATION_STATUSES, SIMULATION_MODES, type IntegrationStatus } from './api';
import { requestRef, useFormatDateTime } from './format';
import { useNotify } from './hooks';
import { Change, FilterSelect, QueryError, QueryState, Technical } from './ui';

const STYLES: Record<IntegrationStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  delivered: 'bg-teal-100 text-teal-900',
  failed: 'bg-red-100 text-red-900',
};

function SimulationControl() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const notify = useNotify();
  const simulation = useQuery({ queryKey: ['simulation'], queryFn: api.simulation });
  const change = useMutation({
    mutationFn: api.setSimulation,
    onError: (error) => notify({ tone: 'error', message: 'simulationNotChanged', error: errorCode(error) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['simulation'] }),
  });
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

export function IntegrationsView() {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const [status, setStatus] = useState('');
  const events = useQuery({
    queryKey: ['integrations', status],
    queryFn: () => api.integrations(status),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <SimulationControl />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{t('integrations.title')}</h2>
          <p className="text-sm text-slate-600">{t('integrations.subtitle')}</p>
        </div>
        <FilterSelect
          label={t('integrations.outcome')}
          value={status}
          onChange={setStatus}
          options={INTEGRATION_STATUSES.map((value) => ({ value, label: t(`integrations.status.${value}`) }))}
        />
      </div>
      <QueryState query={events}>
        {(data) => (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            {data.length ? (
              <table className="w-full min-w-3xl text-sm">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    {(['outcome', 'request', 'statusChange', 'lastAttempt', 'details'] as const).map((heading) => (
                      <th key={heading} scope="col" className="px-4 py-2.5 text-start font-medium">
                        {t(`integrations.${heading}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.map((event) => {
                    const { previousStatus, status: newStatus } = event.payload.request;
                    return (
                      <tr key={event.id} className="align-top">
                        <td className="px-4 py-3">
                          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STYLES[event.status]}`}>
                            {t(`integrations.status.${event.status}`)}
                          </span>
                        </td>
                        <td className="px-4 py-3 wrap-anywhere">
                          <bdi className="text-slate-600">{requestRef(event.requestId)}</bdi>{' '}
                          <bdi>{event.requestTitle}</bdi>
                        </td>
                        <td className="px-4 py-3">
                          <Change from={t(`status.${previousStatus}`)} to={t(`status.${newStatus}`)} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                          {event.lastAttemptAt ? formatDateTime(event.lastAttemptAt) : t('integrations.noAttempt')}
                        </td>
                        <td className="px-4 py-3">
                          <Technical>
                            {event.lastError ?? (event.responseStatus && `HTTP ${event.responseStatus}`)}
                          </Technical>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="py-8 text-center text-sm text-slate-600">
                {t(status ? 'integrations.emptyFiltered' : 'integrations.empty')}
              </p>
            )}
          </div>
        )}
      </QueryState>
    </>
  );
}
