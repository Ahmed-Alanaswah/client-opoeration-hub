import { afterEach, beforeEach, expect, it } from 'vitest';
import { HOUR, startHub, type Hub } from './helpers.js';

let hub: Hub;
beforeEach(async () => void (hub = await startHub()));
afterEach(() => hub.stop());

const dashboard = async () => (await hub.api().get('/api/dashboard').expect(200)).body.data;

it('reports zeros, and no average, for an empty database', async () => {
  const { requests, sla, integrations, alerts, workload } = await dashboard();
  expect(requests).toEqual({
    total: 0,
    open: 0,
    completed: 0,
    unassigned: 0,
    byStatus: { new: 0, in_progress: 0, waiting_for_customer: 0, completed: 0 },
    byPriority: { high: 0, medium: 0, low: 0 },
    averageResolutionSeconds: null,
  });
  expect(sla).toEqual({ on_track: 0, due_soon: 0, breached: 0, met: 0, missed: 0 });
  expect(integrations).toEqual({ failed: 0, retryScheduled: 0, finalFailure: 0 });
  expect(alerts).toEqual([]);
  expect(workload.map((m: any) => m.activeRequests)).toEqual([0, 0, 0, 0]);
});

it('counts exactly what the linked views list', async () => {
  hub.addRule({ name: 'Alert', trigger: 'sla_breached', action: { type: 'create_alert' } });
  const quick = hub.create({ priority: 'low', assigneeId: 1 });
  const slow = hub.create({ priority: 'high', assigneeId: 1 });
  const breached = hub.create({ priority: 'high', assigneeId: 2 });
  hub.create({ priority: 'medium' });

  hub.clock.advance(2 * HOUR);
  await hub.requests.update(quick.id, { status: 'completed' });
  hub.clock.advance(4 * HOUR);
  await hub.simulate('failure');
  await hub.requests.update(slow.id, { status: 'completed' });
  await hub.requests.update(breached.id, { status: 'waiting_for_customer' });
  hub.db.exec(`UPDATE integration_events SET next_attempt_at = NULL WHERE request_id = ${slow.id}`);
  hub.clock.advance(12 * HOUR);

  const data = await dashboard();
  expect(data.requests).toEqual({
    total: 4,
    open: 2,
    completed: 2,
    unassigned: 1,
    byStatus: { new: 1, in_progress: 0, waiting_for_customer: 1, completed: 2 },
    byPriority: { high: 2, medium: 1, low: 1 },
    averageResolutionSeconds: (2 + 6) * 1800, // 2 h and 6 h average to 4 h
  });
  expect(data.sla).toEqual({ on_track: 0, due_soon: 1, breached: 1, met: 1, missed: 1 });
  expect(data.integrations).toEqual({ failed: 2, retryScheduled: 1, finalFailure: 1 });
  expect(data.workload).toEqual([
    { id: 1, name: 'Sara Haddad', activeRequests: 0 },
    { id: 3, name: 'Lina Mansour', activeRequests: 0 },
    { id: 4, name: 'Daniel Reyes', activeRequests: 0 },
    { id: 2, name: 'Omar Khalil', activeRequests: 1 },
  ]);
  expect(data.alerts.map((a: any) => [a.requestId, a.ruleName])).toEqual([
    [breached.id, 'Alert'],
    [slow.id, 'Alert'],
  ]);

  const count = async (path: string) => (await hub.api().get(path).expect(200)).body.data.length;
  expect(await count('/api/requests?status=open&assignee=unassigned')).toBe(data.requests.unassigned);
  expect(await count('/api/requests?sla=breached')).toBe(data.sla.breached);
  expect(await count('/api/requests?sla=due_soon')).toBe(data.sla.due_soon);
  expect(await count('/api/requests?priority=high')).toBe(data.requests.byPriority.high);
  expect(await count('/api/integrations?status=failed')).toBe(data.integrations.failed);
});
