import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';
import type { RuleInput } from '../src/modules/automations/automations.schemas.js';
import type { RetryPolicy } from '../src/modules/integrations/integrations.service.js';
import { createServices } from '../src/services.js';
import { createBackgroundWorker } from '../src/workers/background-worker.js';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
const START = Date.parse('2026-03-01T08:00:00.000Z');

/** Time moves only when a test says so. */
export function createTestClock() {
  let time = START;
  return {
    now: () => new Date(time),
    iso: (offsetMs = 0) => new Date(time + offsetMs).toISOString(),
    advance: (ms: number) => void (time += ms),
  };
}

export const valid = {
  customerName: 'Acme Ltd',
  title: 'Cannot log in',
  description: 'Password reset email never arrives.',
  contactEmail: 'it@acme.example',
  priority: 'medium' as const,
};

/**
 * The whole application on its own database and port, with a controlled clock and a worker that runs
 * only when asked. Webhooks go to the built-in simulator over real HTTP.
 */
export async function startHub({
  path = ':memory:',
  clock = createTestClock(),
  retry = { maxAttempts: 3, baseDelayMs: MINUTE } as RetryPolicy,
} = {}) {
  const db = openDatabase(path);
  // Generous, so that a slow first call on a busy machine is not mistaken for a failure.
  const webhook = { url: '', timeoutMs: 2000 };
  const services = createServices(db, { webhook, retry, now: clock.now });
  const server: Server = createServer(createApp(db, webhook, services)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  webhook.url = `${baseUrl}/mock/webhook`;
  const worker = createBackgroundWorker(services.jobs, MINUTE);
  const api = () => request(baseUrl);

  return {
    ...services,
    db,
    clock,
    webhook,
    worker,
    api,
    create: (overrides: object = {}) => services.requests.create({ ...valid, ...overrides }),
    addRule: (rule: Partial<RuleInput> & Pick<RuleInput, 'trigger' | 'action'>) =>
      services.automations.create({
        name: 'Test rule',
        enabled: true,
        ...rule,
        conditions: { priority: null, status: null, assignment: null, ...rule.conditions },
      }),
    simulate: (mode: string) => api().put('/api/simulation').send({ mode }).expect(200),
    activity: async (requestId: number) =>
      (await api().get(`/api/activity?requestId=${requestId}`).expect(200)).body.data as {
        action: string;
        details: Record<string, any>;
      }[],
    executions: async () => (await api().get('/api/automations/executions').expect(200)).body.data as any[],
    events: async () => (await api().get('/api/integrations').expect(200)).body.data as any[],
    async stop() {
      await worker.stop();
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
      db.close();
    },
  };
}
export type Hub = Awaited<ReturnType<typeof startHub>>;

export function temporaryDatabase() {
  const dir = mkdtempSync(join(tmpdir(), 'hub-'));
  return { path: join(dir, 'hub.db'), remove: () => rmSync(dir, { recursive: true }) };
}
