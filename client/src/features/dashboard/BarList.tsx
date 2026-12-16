import type { ReactNode } from 'react';
import { FILL_TONE } from '../../components/ui/tones';

interface Row {
  key: string;
  label: ReactNode;
  value: number;
  href: string;
}

/** Compares counts by length. The number is always written, so the bar itself is decorative. */
export function BarList({ rows }: { rows: Row[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="space-y-1">
      {rows.map(({ key, label, value, href }) => (
        <li key={key}>
          <a
            href={href}
            className="-mx-2 block rounded-control px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-canvas"
          >
            <span className="flex items-center justify-between gap-4">
              {label}
              <span className="font-semibold tabular-nums">{value}</span>
            </span>
            <span aria-hidden className="mt-1.5 block h-2 overflow-hidden rounded-full bg-sunken">
              <span
                className={`block h-full rounded-e-full transition-[inline-size] duration-300 ${FILL_TONE.brand}`}
                style={{ inlineSize: `${(value / max) * 100}%` }}
              />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
