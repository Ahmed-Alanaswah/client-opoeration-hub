import type { ReactNode } from 'react';
import { CARD } from './Card';

/** Scrolls sideways within its own frame on narrow screens. Cells use `CELL`. */
export function DataTable({
  label,
  headings,
  children,
}: {
  label: string;
  headings: string[];
  children: ReactNode;
}) {
  return (
    // Focusable so that the keyboard can scroll it.
    <div role="region" aria-label={label} tabIndex={0} className={`overflow-x-auto ${CARD}`}>
      <table className="w-full min-w-4xl text-sm">
        <thead className="border-b border-line bg-canvas text-muted">
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-4 py-2.5 text-start font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export const CELL = 'px-4 py-3.5 align-top';
