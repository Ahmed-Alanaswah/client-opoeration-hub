import { STATUSES, type ClientRequest, type TeamMember } from '../../api/contracts';
import { KanbanColumn } from './KanbanColumn';

export function KanbanBoard({
  requests,
  team,
  filtered,
  onOpen,
}: {
  requests: ClientRequest[];
  team: TeamMember[];
  filtered: boolean;
  onOpen: (request: ClientRequest) => void;
}) {
  return (
    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((status) => (
        <KanbanColumn
          key={status}
          status={status}
          requests={requests.filter((request) => request.status === status)}
          team={team}
          filtered={filtered}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}
