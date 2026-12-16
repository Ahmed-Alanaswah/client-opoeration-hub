import { openOverlay } from '../../hooks/useCurrentRoute';
import { requestRef } from '../../lib/format';

/** A request named in another record. Opens its details over the current page. */
export function RequestLink({ id, title }: { id: number; title: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => openOverlay('request', String(id))}
      className="-my-1 rounded-sm py-1 text-start wrap-anywhere transition-colors duration-150 hover:text-accent-ink hover:underline"
    >
      <bdi className="text-muted">{requestRef(id)}</bdi> <bdi>{title}</bdi>
    </button>
  );
}
