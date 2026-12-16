import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MINUTE, startHub, temporaryDatabase, type Hub } from './helpers.js';

let hub: Hub;
beforeEach(async () => void (hub = await startHub()));
afterEach(() => hub.stop());

const attempts = async (id: number) =>
  (await hub.api().get(`/api/integrations/${id}/attempts`).expect(200)).body.data as any[];

/** A saved status change whose first notification was rejected. */
async function failedEvent() {
  await hub.simulate('failure');
  const { id } = hub.create();
  const { request, integration } = await hub.requests.update(id, { status: 'in_progress' });
  expect(integration?.status).toBe('failed');
  expect(request.status).toBe('in_progress');
  return (await hub.events())[0];
}

/** Puts a new event in the state left by a process that stopped during its attempt. */
function interrupt(attemptsMade: number) {
  const { id } = hub.create();
  const request = hub.requests.get(id);
  const eventId = hub.integrations.enqueueStatusChanged(request, 'new', hub.clock.iso());
  hub.db
    .prepare('UPDATE integration_events SET attempts = ?, claim_expires_at = ? WHERE id = ?')
    .run(attemptsMade, hub.clock.iso(MINUTE), eventId);
  hub.db
    .prepare(
      `INSERT INTO integration_attempts (integration_event_id, attempt, source, outcome, started_at)
       VALUES (?, ?, 'initial', 'in_progress', ?)`,
    )
    .run(eventId, attemptsMade, hub.clock.iso());
  return eventId;
}

describe('automatic retries', () => {
  it('clears a scheduled retry if a restart lowers the attempt limit', async () => {
    const file = temporaryDatabase();
    await hub.stop();
    hub = await startHub({ path: file.path });
    const clock = hub.clock;
    const event = await failedEvent();
    await hub.stop();
    hub = await startHub({ path: file.path, clock, retry: { maxAttempts: 1, baseDelayMs: MINUTE } });
    try {
      await hub.worker.runOnce();
      expect((await hub.events())[0]).toMatchObject({
        eventId: event.eventId, attempts: 1, nextAttemptAt: null, finalFailure: true, responseStatus: 503,
      });
      expect(await attempts(event.id)).toHaveLength(1);
      await hub.api().post(`/api/integrations/${event.id}/retry`).expect(200);
      expect((await hub.events())[0]).toMatchObject({ status: 'delivered', attempts: 2 });
    } finally {
      await hub.stop();
      file.remove();
      hub = await startHub();
    }
  });

  it('waits twice as long each time and stops at the attempt limit', async () => {
    const event = await failedEvent();
    expect(event).toMatchObject({ attempts: 1, maxAttempts: 3, nextAttemptAt: hub.clock.iso(MINUTE), finalFailure: false });

    hub.clock.advance(MINUTE - 1);
    await hub.worker.runOnce();
    expect((await hub.events())[0].attempts).toBe(1);

    hub.clock.advance(1);
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ attempts: 2, nextAttemptAt: hub.clock.iso(2 * MINUTE) });

    hub.clock.advance(2 * MINUTE);
    await hub.worker.runOnce();
    const final = (await hub.events())[0];
    expect(final).toMatchObject({ status: 'failed', attempts: 3, nextAttemptAt: null, finalFailure: true });

    hub.clock.advance(1000 * MINUTE);
    await hub.worker.runOnce();
    expect((await hub.events())[0].attempts).toBe(3);
    expect((await attempts(event.id)).map((a) => [a.attempt, a.source, a.outcome, a.responseStatus])).toEqual([
      [1, 'initial', 'failed', 503],
      [2, 'automatic', 'failed', 503],
      [3, 'automatic', 'failed', 503],
    ]);
    expect(hub.requests.get(event.requestId).status).toBe('in_progress');
  });

  it('delivers after recovery with the original event id and payload', async () => {
    const before = await failedEvent();
    await hub.simulate('success');
    hub.clock.advance(MINUTE);
    await hub.worker.runOnce();
    const after = (await hub.events())[0];
    expect(after).toMatchObject({ status: 'delivered', attempts: 2, lastError: null, nextAttemptAt: null });
    expect([after.eventId, after.payload]).toEqual([before.eventId, before.payload]);
    expect((await hub.activity(before.requestId)).map((e) => e.action).slice(0, 2)).toEqual([
      'integration_delivered',
      'integration_failed',
    ]);
  });

  it('is turned off by a limit of one attempt', async () => {
    await hub.stop();
    hub = await startHub({ retry: { maxAttempts: 1, baseDelayMs: MINUTE } });
    expect(await failedEvent()).toMatchObject({ nextAttemptAt: null, finalFailure: true });
  });
});

it('records a redirect response without sending the payload to its target', async () => {
  let targetCalls = 0;
  const receiver = createServer((req, res) => {
    if (req.url === '/notify') res.writeHead(307, { location: '/other' }).end();
    else {
      targetCalls++;
      res.writeHead(200).end();
    }
  }).listen(0, '127.0.0.1');
  await once(receiver, 'listening');
  hub.webhook.url = `http://127.0.0.1:${(receiver.address() as AddressInfo).port}/notify`;
  try {
    const { id } = hub.create();
    const { request, integration } = await hub.requests.update(id, { status: 'in_progress' });
    expect(request.status).toBe('in_progress');
    expect(integration?.status).toBe('failed');
    expect((await hub.events())[0]).toMatchObject({ responseStatus: 307 });
    expect(targetCalls).toBe(0);
  } finally {
    receiver.closeAllConnections();
    await new Promise<void>((resolve) => receiver.close(() => resolve()));
  }
});

describe('manual retry', () => {
  it('works after the final failure and refuses a delivered event', async () => {
    const { id, eventId } = await failedEvent();
    hub.db.exec('UPDATE integration_events SET attempts = 3, next_attempt_at = NULL');
    await hub.simulate('success');
    const res = await hub.api().post(`/api/integrations/${id}/retry`).expect(200);
    expect(res.body.data).toMatchObject({ eventId, status: 'delivered', attempts: 4, finalFailure: false });
    expect((await attempts(id)).at(-1)).toMatchObject({ source: 'manual', outcome: 'delivered' });
    const again = await hub.api().post(`/api/integrations/${id}/retry`).expect(409);
    expect(again.body.error.code).toBe('ALREADY_DELIVERED');
    await hub.api().post('/api/integrations/999/retry').expect(404);
  });

  it('lets only one of several concurrent attempts through', async () => {
    const { id } = await failedEvent();
    await hub.simulate('timeout');
    hub.clock.advance(MINUTE);
    const retry = () => hub.api().post(`/api/integrations/${id}/retry`).then((res) => res.status);
    const [first, second] = await Promise.all([retry(), retry(), hub.worker.runOnce()]);
    expect([first, second].filter((status) => status === 200).length).toBeLessThanOrEqual(1);
    expect((await hub.events())[0].attempts).toBe(2);
    expect(await attempts(id)).toHaveLength(2);
  });
});

describe('recovery after a restart', () => {
  it('resumes a scheduled retry stored by the previous process', async () => {
    const file = temporaryDatabase();
    await hub.stop();
    hub = await startHub({ path: file.path });
    const { clock } = hub;
    const event = await failedEvent();
    await hub.stop();

    // A new process: the simulator is back to accepting requests.
    hub = await startHub({ path: file.path, clock });
    clock.advance(MINUTE);
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ eventId: event.eventId, status: 'delivered', attempts: 2 });
    await hub.stop();
    file.remove();
    hub = await startHub();
  });

  it('retries an interrupted attempt only after its claim expires', async () => {
    const id = interrupt(1);
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ status: 'pending', attempts: 1 });
    expect((await hub.api().post(`/api/integrations/${id}/retry`).expect(409)).body.error.code).toBe(
      'DELIVERY_IN_PROGRESS',
    );
    hub.clock.advance(MINUTE);
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ status: 'delivered', attempts: 2 });
    expect((await attempts(id)).map((a) => a.outcome)).toEqual(['abandoned', 'delivered']);
  });

  it('counts interrupted attempts, so repeated crashes cannot retry forever', async () => {
    interrupt(3);
    hub.clock.advance(MINUTE);
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ status: 'failed', attempts: 3, finalFailure: true });
  });

  it('sends a notification that was committed but never attempted', async () => {
    const { id } = hub.create();
    hub.integrations.enqueueStatusChanged(hub.requests.get(id), 'new', hub.clock.iso());
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ status: 'delivered', attempts: 1 });
  });
});
