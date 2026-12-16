import { useTranslation } from 'react-i18next';
import type { ClientRequest, Status, TeamMember } from '../../api/contracts';
import { RequestCard } from './RequestCard';

export function KanbanColumn({
  status,
  requests,
  team,
  filtered,
  onOpen,
}: {
  status: Status;
  requests: ClientRequest[];
  team: TeamMember[];
  filtered: boolean;
  onOpen: (request: ClientRequest) => void;
}) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby={`column-${status}`} className="rounded-lg bg-slate-200/70 p-3">
      <h2 id={`column-${status}`} className="mb-3 flex justify-between text-sm font-semibold">
        {t(`status.${status}`)}
        <span className="font-normal text-slate-600 tabular-nums">{requests.length}</span>
      </h2>
      {requests.length ? (
        <ul className="space-y-3">
          {requests.map((request) => (
            <RequestCard key={request.id} request={request} team={team} onOpen={() => onOpen(request)} />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-slate-600">
          {t(filtered ? 'board.emptyFiltered' : 'board.empty')}
        </p>
      )}
    </section>
  );
}
