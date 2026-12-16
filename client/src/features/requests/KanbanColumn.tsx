import { useState, type DragEvent } from 'react';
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
  dragged,
  onDrag,
  onDrop,
}: {
  status: Status;
  requests: ClientRequest[];
  team: TeamMember[];
  now: string;
  filtered: boolean;
  dragged: ClientRequest | null;
  onDrag: (request: ClientRequest | null) => void;
  /** Only given while a card that can be dropped here is being dragged. */
  onDrop: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const [over, setOver] = useState(false);
  const { icon, tone } = STATUS_STYLES[status];

  const dropTarget = onDrop && {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setOver(true);
    },
    onDragLeave: (event: DragEvent) => {
      // Moving onto a card inside the column also counts as leaving the column itself.
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setOver(false);
      onDrop();
      onDrag(null);
    },
  };

  return (
    <section
      aria-labelledby={`column-${status}`}
      data-drop={onDrop && (over ? 'over' : 'allowed')}
      {...dropTarget}
      className="w-[min(85vw,20rem)] shrink-0 snap-start rounded-card bg-sunken p-2.5 -outline-offset-2 transition-colors duration-150 data-drop:outline-2 data-drop:outline-dashed data-[drop=allowed]:outline-control/60 data-[drop=over]:bg-accent-soft data-[drop=over]:outline-accent-solid xl:w-auto xl:min-w-0"
    >
      <h2 id={`column-${status}`} className="flex items-center gap-2 px-1.5 pt-1 pb-3 text-sm font-semibold">
        <Icon name={icon} className={`size-4.5 ${MARK_TONE[tone]}`} />
        {t(`status.${status}`)}
        <span
          // A new element for each number, so that a change is noticed.
          key={requests.length}
          className="ms-auto animate-bump rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted tabular-nums"
        >
          {requests.length}
        </span>
      </h2>
      {requests.length ? (
        <ul className="space-y-2.5">
          {requests.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              team={team}
              now={now}
              dragged={dragged?.id === request.id}
              onDrag={onDrag}
            />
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
