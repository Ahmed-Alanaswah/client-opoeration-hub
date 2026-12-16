import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Message } from './Message';

/**
 * Keeps the rest of the application usable when one part cannot be shown. The usual cause is a file
 * that is gone because a new version was installed while this one was open, which a reload fixes.
 */
export class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? <LoadError /> : this.props.children;
  }
}

function LoadError() {
  const { t } = useTranslation();
  return (
    <div className="mb-4">
      <Message
        tone="danger"
        action={
          <Button size="sm" icon="refresh" onClick={() => window.location.reload()}>
            {t('common.reload')}
          </Button>
        }
      >
        {t('errors.notLoaded')}
      </Message>
    </div>
  );
}
