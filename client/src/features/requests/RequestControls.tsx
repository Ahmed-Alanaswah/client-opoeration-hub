import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { STATUSES, type ClientRequest, type Status, type TeamMember } from '../../api/contracts';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Controls';
import { AssigneeOptions } from './AssigneeOptions';
import { usePendingUpdates, useSmartAssign, useUpdateRequest } from './mutations';

/** Changes the stage and the assignee in place. The status menu does the same as dragging a card. */
export function RequestControls({ request, team }: { request: ClientRequest; team: TeamMember[] }) {
  const { t } = useTranslation();
  const id = useId();
  const update = useUpdateRequest();
  const smartAssign = useSmartAssign(request.id);
  const pending = usePendingUpdates().get(request.id);
  const busy = Boolean(pending) || smartAssign.isPending;
  const assigneeId = pending?.assigneeId !== undefined ? pending.assigneeId : request.assignee?.id;

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-xs text-muted">
      <label htmlFor={`${id}-status`}>{t('fields.status')}</label>
      <Select
        dense
        id={`${id}-status`}
        value={pending?.status ?? request.status}
        disabled={busy}
        onChange={(e) => update.mutate({ id: request.id, patch: { status: e.target.value as Status } })}
      >
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {t(`status.${status}`)}
          </option>
        ))}
      </Select>
      <label htmlFor={`${id}-assignee`}>{t('fields.assigneeId')}</label>
      <Select
        dense
        id={`${id}-assignee`}
        value={assigneeId ?? ''}
        disabled={busy}
        onChange={(e) =>
          update.mutate({ id: request.id, patch: { assigneeId: e.target.value ? Number(e.target.value) : null } })
        }
      >
        <AssigneeOptions team={team} current={request.assignee} />
      </Select>
      {!request.assignee && request.status !== 'completed' && (
        <div className="col-start-2">
          <Button
            size="sm"
            icon="balance"
            loading={smartAssign.isPending}
            disabled={busy}
            onClick={() => smartAssign.mutate()}
          >
            {t('board.smartAssign')}
          </Button>
        </div>
      )}
    </div>
  );
}
