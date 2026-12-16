import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClientRequest, TeamMember } from '../../api/contracts';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { CARD } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { openOverlay } from '../../hooks/useCurrentRoute';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { requestRef } from '../../lib/format';
import { SlaIndicator } from '../sla/SlaIndicator';
import { usePendingUpdates } from './mutations';
import { overdueDays } from './overdue';
import { PriorityBadge } from './PriorityBadge';
import { RequestControls } from './RequestControls';

export function RequestCard({
  request,
  team,
  now,
  dragged,
  onDrag,
}: {
  request: ClientRequest;
  team: TeamMember[];
  now: string;
  dragged: boolean;
  onDrag: (request: ClientRequest | null) => void;
}) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const title = useRef<HTMLButtonElement>(null);
  const busy = usePendingUpdates().has(request.id);
  const overdue = overdueDays(request);

  // Changing the status moves the card to another column, where it is a new element. A keyboard
  // user who was on its status menu would otherwise be sent back to the start of the page.
  const arrived = useRef(busy);
  useEffect(() => {
    if (arrived.current && document.activeElement === document.body) title.current?.focus();
  }, []);

  return (
    <li
      aria-busy={busy}
      draggable={!busy}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', `${requestRef(request.id)} ${request.title}`);
        // After the browser has taken its picture of the card.
        setTimeout(() => onDrag(request));
      }}
      onDragEnd={() => onDrag(null)}
      data-dragged={dragged || undefined}
      className={`group/card animate-enter p-3.5 transition duration-200 hover:shadow-raised aria-busy:opacity-70 data-dragged:opacity-40 pointer-fine:not-aria-busy:cursor-grab ${CARD}`}
    >
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="me-0.5 tabular-nums">{requestRef(request.id)}</span>
        <PriorityBadge priority={request.priority} />
        {overdue !== null && <Badge icon="history">{t('overdue.days', { count: overdue })}</Badge>}
        {busy ? (
          <span className="ms-auto flex items-center gap-1">
            <Icon name="refresh" className="size-3.5 animate-spin" />
            {t('common.saving')}
          </span>
        ) : (
          <Icon
            name="grip"
            className="ms-auto hidden size-4 opacity-50 transition-opacity duration-150 group-hover/card:opacity-100 pointer-fine:block"
          />
        )}
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button
            ref={title}
            type="button"
            aria-haspopup="dialog"
            onClick={() => openOverlay('request', String(request.id))}
            className="-my-1 block w-full rounded-sm py-1 text-start text-sm leading-snug font-semibold wrap-anywhere transition-colors duration-150 hover:text-accent-ink hover:underline"
          >
            <bdi>{request.title}</bdi>
          </button>
          <p className="mt-0.5 text-sm wrap-anywhere text-muted">
            <bdi>{request.customerName}</bdi>
          </p>
        </div>
        <Avatar name={request.assignee?.name ?? null} />
      </div>

      {request.sla && (
        <div className="mt-3">
          <SlaIndicator sla={request.sla} now={now} />
        </div>
      )}

      <div className="mt-3">
        <RequestControls request={request} team={team} />
      </div>

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-t border-line pt-2.5 text-xs text-muted">
        {request.sla && (
          <>
            <dt>{t('board.due')}</dt>
            <dd className="text-end tabular-nums">{formatDateTime(request.sla.dueAt)}</dd>
          </>
        )}
        <dt>{t('board.created')}</dt>
        <dd className="text-end tabular-nums">{formatDateTime(request.createdAt)}</dd>
        <dt>{t('board.updated')}</dt>
        <dd className="text-end tabular-nums">{formatDateTime(request.updatedAt)}</dd>
      </dl>
    </li>
  );
}
