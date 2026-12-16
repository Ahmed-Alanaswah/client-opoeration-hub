import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Dialog, DialogFooter } from './Dialog';

/** Asks before something that cannot be undone. Focus starts on the safe choice. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog title={title} description={description} width="max-w-md" role="alertdialog" onClose={onClose}>
      {(close) => (
        <DialogFooter>
          <Button onClick={close} data-autofocus>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            icon="trash"
            onClick={() => {
              onConfirm();
              close();
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      )}
    </Dialog>
  );
}
