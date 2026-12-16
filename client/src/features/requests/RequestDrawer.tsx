import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../components/ui/Dialog';
import { LoadBoundary } from '../../components/ui/LoadBoundary';
import { Message } from '../../components/ui/Message';
import { QueryState } from '../../components/ui/QueryState';
import { RowsSkeleton } from '../../components/ui/Skeleton';
import { requestRef } from '../../lib/format';
import { lazyComponent } from '../../lib/lazyComponent';
import { ALL_REQUESTS, useRequests, useTeamMembers } from './queries';
import { RequestDetails } from './RequestDetails';

/** Separate, because form handling and validation are large and reading does not need them. */
const RequestForm = lazyComponent(async () => (await import('./RequestForm')).RequestForm);

/** Everything known about one request. Its details are edited in the same place. */
export function RequestDrawer({ requestId, onClose }: { requestId: number; onClose: () => void }) {
  const { t } = useTranslation();
  // The full list is usually loaded already, so the drawer opens without waiting for the server.
  const requests = useRequests(ALL_REQUESTS);
  const teamMembers = useTeamMembers();
  const team = teamMembers.data ?? [];
  const request = requests.data?.data.find(({ id }) => id === requestId);
  const [view, setView] = useState<'opened' | 'editing' | 'edited'>('opened');
  const stopEditing = () => setView('edited');

  const content = (now: string) => {
    if (!request) {
      return (
        <div className="p-5 sm:p-6">
          <Message tone="danger">{t('errors.NOT_FOUND')}</Message>
        </div>
      );
    }
    if (view === 'editing') {
      return (
        <LoadBoundary>
          <Suspense fallback={<RowsSkeleton framed={false} />}>
            <div className="animate-fade">
              <RequestForm request={request} team={team} onSaved={stopEditing} onCancel={stopEditing} />
            </div>
          </Suspense>
        </LoadBoundary>
      );
    }
    return (
      <RequestDetails
        request={request}
        team={team}
        now={now}
        focusEdit={view === 'edited'}
        onEdit={() => setView('editing')}
      />
    );
  };

  return (
    <Dialog
      placement="end"
      width="max-w-2xl"
      title={request ? requestRef(request.id) : t('details.title')}
      description={request?.title}
      onClose={onClose}
    >
      {() => (
        <QueryState query={requests} skeleton={<RowsSkeleton framed={false} />}>
          {({ serverTime }) => content(serverTime)}
        </QueryState>
      )}
    </Dialog>
  );
}
