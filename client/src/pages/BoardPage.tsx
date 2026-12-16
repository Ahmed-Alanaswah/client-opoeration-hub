import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClientRequest } from '../api/contracts';
import { QueryError } from '../components/ui/QueryError';
import { QueryState } from '../components/ui/QueryState';
import { KanbanBoard } from '../features/requests/KanbanBoard';
import { useRequests, useTeamMembers } from '../features/requests/queries';
import { RequestDialog } from '../features/requests/RequestDialog';
import { RequestFilters } from '../features/requests/RequestFilters';

export function BoardPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [editing, setEditing] = useState<ClientRequest | 'new' | null>(null);
  const requests = useRequests(filters);
  const teamMembers = useTeamMembers();
  const team = teamMembers.data ?? [];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <RequestFilters filters={filters} onChange={setFilters} />
        <button type="button" className="btn-primary ms-auto" onClick={() => setEditing('new')}>
          {t('board.newRequest')}
        </button>
      </div>

      {/* When both fail, one message is enough. */}
      {!requests.error && <QueryError query={teamMembers} />}
      <QueryState query={requests}>
        {(data) => (
          <KanbanBoard
            requests={data}
            team={team}
            filtered={Boolean(filters.status || filters.priority)}
            onOpen={setEditing}
          />
        )}
      </QueryState>

      {editing && (
        <RequestDialog
          request={editing === 'new' ? null : editing}
          team={team}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
