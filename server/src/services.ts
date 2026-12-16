import type { Db } from './db.js';
import { createAutomationEngine } from './modules/automations/automation-engine.js';
import { createAutomationService } from './modules/automations/automations.service.js';
import { createEventQueue } from './modules/events/event-queue.js';
import { createIntegrationService, type RetryPolicy } from './modules/integrations/integrations.service.js';
import type { WebhookOptions } from './modules/integrations/webhook-client.js';
import { createRequestService } from './modules/requests/requests.service.js';
import { createSlaService } from './modules/sla/sla.service.js';
import { systemClock, type Clock } from './shared/clock.js';
import type { Job } from './workers/background-worker.js';

export type Services = ReturnType<typeof createServices>;

/** Wires the modules together. HTTP routes and background jobs share these instances. */
export function createServices(
  db: Db,
  { webhook, retry, now = systemClock }: { webhook: WebhookOptions; retry?: RetryPolicy; now?: Clock },
) {
  const events = createEventQueue(db, now);
  const sla = createSlaService({ db, now, events });
  const integrations = createIntegrationService({ db, now, webhook, retry });
  const requests = createRequestService({ db, now, events, sla, integrations });
  const automations = createAutomationService({ db, now });
  // Requests announce events without knowing about automation, which keeps the modules acyclic.
  events.onEvent(createAutomationEngine({ db, now, requests }).handle);

  const jobs: Job[] = [
    { name: 'SLA breach detection', run: () => sla.recordBreaches() },
    { name: 'automation of pending events', run: () => events.dispatchPending() },
    { name: 'webhook retries and recovery', run: () => integrations.processDue() },
  ];

  return { db, now, sla, integrations, requests, automations, jobs };
}
