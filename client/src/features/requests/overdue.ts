import type { ClientRequest } from '../../api/contracts';

/** Assumption A8 in docs/discovery.md: open requests older than this are flagged. */
const ATTENTION_AFTER_HOURS = 48;

/** Days a request has been open, or null when it is recent or completed. */
export function overdueDays(request: ClientRequest): number | null {
  if (request.status === 'completed') return null;
  const hours = (Date.now() - Date.parse(request.createdAt)) / 3_600_000;
  return hours >= ATTENTION_AFTER_HOURS ? Math.floor(hours / 24) : null;
}
