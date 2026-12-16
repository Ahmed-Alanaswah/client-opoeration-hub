import { useTranslation } from 'react-i18next';
import { Dialog } from '../../components/ui/Dialog';
import { useTeamMembers } from './queries';
import { RequestForm } from './RequestForm';

export function NewRequestDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const team = useTeamMembers();
  return (
    <Dialog title={t('form.createTitle')} description={t('form.createHint')} width="max-w-2xl" onClose={onClose}>
      {(close) => <RequestForm request={null} team={team.data ?? []} onSaved={close} onCancel={close} />}
    </Dialog>
  );
}
