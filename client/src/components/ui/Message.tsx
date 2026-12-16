import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { SOFT_TONE } from './tones';

const ICONS: Record<'info' | 'warning' | 'danger', IconName> = { info: 'info', warning: 'warning', danger: 'x-circle' };

/** Information that belongs to the page or form around it. A problem is announced as it appears. */
export function Message({
  tone,
  action,
  children,
}: {
  tone: keyof typeof ICONS;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={`flex animate-fade flex-wrap items-center gap-x-4 gap-y-2 rounded-control border px-4 py-3 text-sm ${SOFT_TONE[tone]}`}
    >
      <Icon name={ICONS[tone]} className="size-5" />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
