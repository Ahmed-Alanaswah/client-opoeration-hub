import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClientRequest, TeamMember } from '../../api/contracts';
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
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className={`m-auto w-full rounded-lg p-6 shadow-xl backdrop:bg-slate-900/40 ${request ? 'max-w-5xl' : 'max-w-2xl'}`}
    >
      <h2 id="dialog-title" className="mb-5 text-lg font-semibold">
        {request ? t('form.editTitle', { ref: requestRef(request.id) }) : t('form.createTitle')}
      </h2>
      <div className={request ? 'grid gap-8 lg:grid-cols-[3fr_2fr]' : ''}>
        <RequestForm
          request={request}
          team={team}
          onSaved={onClose}
          onCancel={() => dialog.current?.close()}
        />
        {request && <RequestHistory requestId={request.id} />}
      </div>
    </dialog>
  );
}
