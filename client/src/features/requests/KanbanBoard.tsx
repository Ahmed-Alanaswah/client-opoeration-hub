import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { STATUSES, type ClientRequest, type TeamMember } from '../../api/contracts';
import { KanbanColumn } from './KanbanColumn';
import { usePendingUpdates, useUpdateRequest } from './mutations';

/**
 * Four columns side by side. Below the `xl` width the board scrolls sideways, one column at a time.
 * A card moves as soon as its status is changed, and moves back if the server refuses.
 */
export function KanbanBoard({
  requests,
  team,
  now,
  filtered,
}: {
  requests: ClientRequest[];
  team: TeamMember[];
  now: string;
  filtered: boolean;
}) {
  const { t } = useTranslation();
  const update = useUpdateRequest();
  const pending = usePendingUpdates();
  const [dragged, setDragged] = useState<ClientRequest | null>(null);
  const stage = (request: ClientRequest) => pending.get(request.id)?.status ?? request.status;

  return (
    <div
      role="region"
      aria-label={t('board.title')}
      // Focusable so that the keyboard can scroll it.
      tabIndex={0}
      className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8 xl:mx-0 xl:grid xl:grid-cols-4 xl:overflow-visible xl:px-0"
    >
      {STATUSES.map((status) => (
        <KanbanColumn
          key={status}
          status={status}
          requests={requests.filter((request) => stage(request) === status)}
          team={team}
          now={now}
          filtered={filtered}
          dragged={dragged}
          onDrag={setDragged}
          // A card dropped where it already is changes nothing, so that column does not accept it.
          onDrop={
            dragged && stage(dragged) !== status
              ? () => update.mutate({ id: dragged.id, patch: { status } })
              : undefined
          }
        />
      ))}
    </div>
  );
}
