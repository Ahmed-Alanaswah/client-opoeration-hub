import { useTranslation } from 'react-i18next';
import type { ClientRequest, Status, TeamMember } from '../../api/contracts';
import { Icon } from '../../components/ui/Icon';
import { MARK_TONE } from '../../components/ui/tones';
import { RequestCard } from './RequestCard';
import { STATUS_STYLES } from './statusStyles';

export function KanbanColumn({
  status,
  requests,
  team,
  now,
  filtered,
  onOpen,
}: {
  status: Status;
  requests: ClientRequest[];
  team: TeamMember[];
  now: string;
  filtered: boolean;
  onOpen: (request: ClientRequest) => void;
}) {
  const { t } = useTranslation();
  const { icon, tone } = STATUS_STYLES[status];
  return (
    <section
      aria-labelledby={`column-${status}`}
      className="w-[min(85vw,20rem)] shrink-0 snap-start rounded-card bg-sunken p-2.5 xl:w-auto xl:min-w-0"
    >
      <h2 id={`column-${status}`} className="flex items-center gap-2 px-1.5 pt-1 pb-3 text-sm font-semibold">
        <Icon name={icon} className={`size-4.5 ${MARK_TONE[tone]}`} />
        {t(`status.${status}`)}
        <span className="ms-auto rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted tabular-nums">
          {requests.length}
        </span>
      </h2>
      {requests.length ? (
        <ul className="space-y-2.5">
          {requests.map((request) => (
            <RequestCard key={request.id} request={request} team={team} now={now} onOpen={() => onOpen(request)} />
          ))}
        </ul>
      ) : (
        <p className="rounded-control border border-dashed border-control/60 px-3 py-8 text-center text-sm text-muted">
          {t(filtered ? 'board.emptyFiltered' : 'board.empty')}
        </p>
      )}
    </section>
  );
}
