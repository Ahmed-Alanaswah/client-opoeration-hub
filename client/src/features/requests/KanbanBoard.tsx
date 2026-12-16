import { useTranslation } from 'react-i18next';
import { STATUSES, type ClientRequest, type TeamMember } from '../../api/contracts';
import { KanbanColumn } from './KanbanColumn';

/** Four columns side by side. Below the `xl` width the board scrolls sideways, one column at a time. */
export function KanbanBoard({
  requests,
  team,
  now,
  filtered,
  onOpen,
}: {
  requests: ClientRequest[];
  team: TeamMember[];
  now: string;
  filtered: boolean;
  onOpen: (request: ClientRequest) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="region"
      aria-label={t('board.title')}
      // Focusable so that the keyboard can scroll it.
      tabIndex={0}
      className="-mx-4 flex snap-x scroll-px-4 items-start gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8 xl:mx-0 xl:grid xl:grid-cols-4 xl:overflow-visible xl:px-0"
    >
      {STATUSES.map((status) => (
        <KanbanColumn
          key={status}
          status={status}
          requests={requests.filter((request) => request.status === status)}
          team={team}
          now={now}
          filtered={filtered}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}
