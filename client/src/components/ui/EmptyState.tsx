import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Says why there is nothing here and, where possible, what to do about it. */
export function EmptyState({ icon, text, action }: { icon: IconName; text: string; action?: ReactNode }) {
  return (
    <div className="flex animate-fade flex-col items-center gap-3 px-4 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-sunken text-muted">
        <Icon name={icon} className="size-5" />
      </span>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}
