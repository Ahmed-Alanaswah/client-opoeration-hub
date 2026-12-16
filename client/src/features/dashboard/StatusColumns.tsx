import { useTranslation } from 'react-i18next';
import { STATUSES, type Status } from '../../api/contracts';
import { FILL_TONE } from '../../components/ui/tones';
import { routeHref } from '../../hooks/useCurrentRoute';

/** Requests at each stage, in workflow order. The number is always written, so the column is decorative. */
export function StatusColumns({ counts }: { counts: Record<Status, number> }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...Object.values(counts));
  return (
    <ul className="grid flex-1 grid-cols-4 gap-2">
      {STATUSES.map((status) => (
        <li key={status}>
          <a
            href={routeHref('board', { status })}
            className="flex h-full flex-col rounded-control p-1.5 text-center transition-colors duration-150 hover:bg-canvas"
          >
            <span className="flex h-40 flex-col justify-end border-b border-line">
              <span className="mb-1 text-sm font-semibold tabular-nums">{counts[status]}</span>
              <span
                aria-hidden
                className={`mx-auto w-full max-w-11 rounded-t transition-[block-size] duration-300 ${FILL_TONE.brand}`}
                style={{ blockSize: `${(counts[status] / max) * 78}%` }}
              />
            </span>
            <span className="mt-2 text-xs text-muted">{t(`status.${status}`)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
