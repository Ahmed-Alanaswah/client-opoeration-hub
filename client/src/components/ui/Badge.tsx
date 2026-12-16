import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { SOFT_TONE, type Tone } from './tones';

/** A short status. The words carry it; the icon and colour make it quicker to find. */
export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${SOFT_TONE[tone]}`}
    >
      {icon && <Icon name={icon} className="size-3.5" />}
      {children}
    </span>
  );
}
