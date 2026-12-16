import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, type IntegrationStatus, type SimulationMode } from './api';
import { formatDateTime, requestRef, STATUS_LABELS } from './format';
import { useNotify } from './hooks';
import { FilterSelect, QueryState } from './ui';

const LABELS: Record<IntegrationStatus, string> = {
  pending: 'Pending',
  delivered: 'Delivered',
  failed: 'Failed',
};
const STYLES: Record<IntegrationStatus, string> = {
  pending: 'bg-amber-100 text-amber-900',
  delivered: 'bg-teal-100 text-teal-900',
  failed: 'bg-red-100 text-red-900',
};

const MODES: Record<SimulationMode, string> = {
  success: 'Accept (HTTP 200)',
  failure: 'Reject (HTTP 503)',
  timeout: 'Never respond',
};

function SimulationControl() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const simulation = useQuery({ queryKey: ['simulation'], queryFn: api.simulation });
  const change = useMutation({
    mutationFn: api.setSimulation,
    onError: (error) => notify({ tone: 'error', text: `Simulation not changed. ${error.message}` }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['simulation'] }),
  });
  const mode = change.isPending ? change.variables : simulation.data?.mode;

  return (
    <fieldset className="mb-6 rounded-lg border border-slate-300 bg-white px-4 pt-1 pb-4" disabled={change.isPending}>
      <legend className="px-1 text-sm font-semibold">Demo control: simulated external system</legend>
      <p className="mb-3 text-sm text-slate-600">
        Choose how the simulated endpoint answers the next status change. Requests are saved either way.
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {Object.entries(MODES).map(([key, text]) => (
          <label key={key} className="flex items-center gap-2">
            <input
              type="radio"
              name="simulation"
              className="accent-teal-800"
              checked={mode === key}
              onChange={() => change.mutate(key as SimulationMode)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function IntegrationsView() {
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
          <h2 className="text-lg font-semibold">Notifications</h2>
          <p className="text-sm text-slate-600">
            One is sent for each status change. The latest 200, newest first.
          </p>
        </div>
        <FilterSelect label="Outcome" value={status} onChange={setStatus} options={LABELS} />
      </div>
      <QueryState query={events}>
        {(data) => (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            {data.length ? (
              <table className="w-full min-w-3xl text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    {['Outcome', 'Request', 'Status change', 'Last attempt', 'Details'].map((heading) => (
                      <th key={heading} scope="col" className="px-4 py-2.5 font-medium">
                        {heading}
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
                            {LABELS[event.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 wrap-anywhere">
                          <span className="text-slate-600">{requestRef(event.requestId)}</span> {event.requestTitle}
                        </td>
                        <td className="px-4 py-3">
                          {STATUS_LABELS[previousStatus]} → {STATUS_LABELS[newStatus]}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                          {event.lastAttemptAt ? formatDateTime(event.lastAttemptAt) : 'No recorded attempt'}
                        </td>
                        <td className="px-4 py-3">{event.lastError ?? (event.responseStatus && `HTTP ${event.responseStatus}`)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="py-8 text-center text-sm text-slate-600">
                {status ? 'No notifications with this outcome' : 'Nothing sent yet. Change a request’s status to send one.'}
              </p>
            )}
          </div>
        )}
      </QueryState>
    </>
  );
}
