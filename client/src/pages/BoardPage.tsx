import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClientRequest } from '../api/contracts';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { QueryError } from '../components/ui/QueryError';
import { QueryState } from '../components/ui/QueryState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { useRouteFilters } from '../hooks/useCurrentRoute';
import { KanbanBoard } from '../features/requests/KanbanBoard';
import { REQUEST_FILTERS, useRequests, useTeamMembers } from '../features/requests/queries';
import { RequestDialog } from '../features/requests/RequestDialog';
import { RequestFilters } from '../features/requests/RequestFilters';

export function BoardPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useRouteFilters('board', REQUEST_FILTERS);
  const [editing, setEditing] = useState<ClientRequest | 'new' | null>(null);
  const requests = useRequests(filters);
  const teamMembers = useTeamMembers();
  const team = teamMembers.data ?? [];

  return (
    <>
      <PageHeader title={t('board.title')} subtitle={t('board.subtitle')}>
        <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
          {t('board.newRequest')}
        </Button>
      </PageHeader>
      <RequestFilters filters={filters} team={team} onChange={setFilters} />

      {/* When both fail, one message is enough. */}
      {!requests.error && <QueryError query={teamMembers} />}
      <QueryState
        query={requests}
        skeleton={<CardSkeleton count={4} height="h-72" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" />}
      >
        {({ data, serverTime }) => (
          <KanbanBoard
            requests={data}
            team={team}
            now={serverTime}
            filtered={Object.values(filters).some(Boolean)}
            onOpen={setEditing}
          />
        )}
      </QueryState>

      {editing && (
        <RequestDialog
          key={editing === 'new' ? 'new' : editing.id}
          request={editing === 'new' ? null : editing}
          team={team}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
