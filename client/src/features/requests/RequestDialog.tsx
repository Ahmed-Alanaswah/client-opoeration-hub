import { useTranslation } from 'react-i18next';
import type { ClientRequest, TeamMember } from '../../api/contracts';
import { Dialog } from '../../components/ui/Dialog';
import { requestRef } from '../../lib/format';
import { RequestForm } from './RequestForm';
import { RequestHistory } from './RequestHistory';

export function RequestDialog({
  request,
  team,
  onClose,
}: {
  request: ClientRequest | null;
  team: TeamMember[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      title={request ? t('form.editTitle', { ref: requestRef(request.id) }) : t('form.createTitle')}
      description={request ? request.title : t('form.createHint')}
      width={request ? 'max-w-5xl' : 'max-w-2xl'}
      onClose={onClose}
    >
      {(close) => (
        <div className={request ? 'grid lg:grid-cols-[3fr_2fr]' : ''}>
          <RequestForm request={request} team={team} onSaved={close} onCancel={close} />
          {request && <RequestHistory requestId={request.id} />}
        </div>
      )}
    </Dialog>
  );
}
