import type { AttemptOutcome } from './integrations.repository.js';

export interface WebhookOptions {
  url: string;
  timeoutMs: number;
}

/** One bounded HTTP attempt. Every failure is returned as an outcome; it never throws. */
export async function sendWebhook(
  payload: Record<string, unknown>,
  { url, timeoutMs }: WebhookOptions,
): Promise<AttemptOutcome> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    void response.body?.cancel().catch(() => {});
    return {
      responseStatus: response.status,
      error: response.ok ? null : `Endpoint responded with HTTP ${response.status}`,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      return { responseStatus: null, error: `No response within ${timeoutMs} ms` };
    }
    // fetch reports "fetch failed" and keeps the useful reason in `cause`.
    const cause = err instanceof Error ? (err.cause as { code?: string; message?: string }) : undefined;
    const reason = cause?.code || cause?.message || String(err);
    return { responseStatus: null, error: `Could not reach endpoint (${reason})` };
  }
}
