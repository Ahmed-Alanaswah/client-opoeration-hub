import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HOUR, MINUTE, startHub, type Hub } from './helpers.js';

let hub: Hub;
beforeEach(async () => void (hub = await startHub()));
afterEach(() => hub.stop());

const breaches = async (id: number) =>
  (await hub.activity(id)).filter((entry) => entry.action === 'sla_breached').length;

describe('deadline calculation', () => {
  it.each([
    ['high', 4],
    ['medium', 24],
    ['low', 72],
  ])('gives a %s request %i hours from creation', (priority, hours) => {
    const { sla, createdAt } = hub.create({ priority });
    expect(sla).toEqual({
      status: 'on_track',
      startedAt: createdAt,
      warnAt: hub.clock.iso(hours * 0.75 * HOUR),
      dueAt: hub.clock.iso(hours * HOUR),
      breachedAt: null,
    });
  });

  it('moves from on track to due soon to breached as time passes', () => {
    const { id } = hub.create({ priority: 'high' });
    const status = () => hub.requests.get(id).sla?.status;
    hub.clock.advance(3 * HOUR - 1);
    expect(status()).toBe('on_track');
    hub.clock.advance(1);
    expect(status()).toBe('due_soon');
    hub.clock.advance(HOUR);
    expect(status()).toBe('due_soon');
    hub.clock.advance(1);
    expect(status()).toBe('breached');
  });

  it('recalculates from the original start when the priority changes', async () => {
    const { id, createdAt } = hub.create({ priority: 'low' });
    hub.clock.advance(HOUR);
    const { request } = await hub.requests.update(id, { priority: 'high' });
    expect(request.sla).toMatchObject({ startedAt: createdAt, dueAt: hub.clock.iso(3 * HOUR) });
  });

  it('freezes the outcome on completion and starts a new clock on reopening', async () => {
    const { id } = hub.create({ priority: 'high' });
    hub.clock.advance(HOUR);
    await hub.requests.update(id, { status: 'completed' });
    hub.clock.advance(100 * HOUR);
    await hub.worker.runOnce();
    expect(hub.requests.get(id).sla).toMatchObject({ status: 'met', breachedAt: null });
    expect(await breaches(id)).toBe(0);

    const { request } = await hub.requests.update(id, { status: 'in_progress' });
    expect(request).toMatchObject({
      completedAt: null,
      sla: { status: 'on_track', startedAt: hub.clock.iso(), dueAt: hub.clock.iso(4 * HOUR) },
    });
  });

  it('applies a new policy to later deadlines without moving existing ones', async () => {
    const before = hub.create({ priority: 'high' });
    const policies = { high: 30, medium: 60, low: 90 };
    const res = await hub.api().put('/api/sla/policies').send(policies).expect(200);
    expect(res.body.data.map((p: any) => [p.priority, p.resolutionMinutes])).toEqual(Object.entries(policies));
    expect(hub.requests.get(before.id).sla).toEqual(before.sla);
    expect(hub.create({ priority: 'high' }).sla?.dueAt).toBe(hub.clock.iso(30 * MINUTE));
  });

  it.each([{ high: 0 }, { high: 1.5 }, { high: '60' }, { low: 525_601 }, { urgent: 5 }])(
    'rejects the invalid policy %j and keeps the old one',
    async (change) => {
      const before = hub.sla.policies();
      await hub.api().put('/api/sla/policies').send({ high: 60, medium: 60, low: 60, ...change }).expect(400);
      expect(hub.sla.policies()).toEqual(before);
    },
  );
});

describe('breach detection', () => {
  it('leaves breach automation for the worker when an edit is rejected', async () => {
    hub.addRule({ trigger: 'sla_breached', action: { type: 'smart_assign' } });
    const { id } = hub.create({ priority: 'high' });
    hub.clock.advance(5 * HOUR);

    await hub.api().patch(`/api/requests/${id}`).send({ assigneeId: 999 }).expect(400);
    expect(hub.requests.get(id).assignee).toBeNull();
    expect(await breaches(id)).toBe(0);

    await hub.worker.runOnce();
    expect(hub.requests.get(id).assignee?.id).toBe(1);
    expect(await breaches(id)).toBe(1);
  });

  it('records a missed deadline once, however often the worker runs', async () => {
    const { id } = hub.create({ priority: 'high' });
    hub.clock.advance(4 * HOUR);
    await hub.worker.runOnce();
    expect(await breaches(id)).toBe(0);
    hub.clock.advance(1);
    await hub.worker.runOnce();
    await hub.worker.runOnce();
    hub.clock.advance(HOUR);
    await hub.worker.runOnce();
    expect(await breaches(id)).toBe(1);
    expect(hub.requests.get(id).updatedAt).toBe(hub.requests.get(id).createdAt);
  });

  it('does not repeat a breach when escalation keeps the deadline in the past', async () => {
    const { id } = hub.create({ priority: 'medium' });
    hub.clock.advance(25 * HOUR);
    await hub.worker.runOnce();
    await hub.requests.update(id, { priority: 'high' });
    await hub.worker.runOnce();
    expect(await breaches(id)).toBe(1);
  });

  it('records a second breach only for a second deadline', async () => {
    const { id } = hub.create({ priority: 'high' });
    hub.clock.advance(5 * HOUR);
    await hub.worker.runOnce();
    const { request } = await hub.requests.update(id, { priority: 'medium' });
    expect(request.sla).toMatchObject({ status: 'on_track', breachedAt: null });
    hub.clock.advance(20 * HOUR);
    await hub.worker.runOnce();
    expect(await breaches(id)).toBe(2);
  });

  it('records a breach the worker had not seen before the request is completed late', async () => {
    const { id } = hub.create({ priority: 'high' });
    hub.clock.advance(5 * HOUR);
    const { request } = await hub.requests.update(id, { status: 'completed' });
    expect(request.sla?.status).toBe('missed');
    expect(await breaches(id)).toBe(1);
  });
});

it('filters requests by SLA status, openness and assignee', async () => {
  const late = hub.create({ priority: 'high', assigneeId: 1 });
  const done = hub.create({ priority: 'low' });
  await hub.requests.update(done.id, { status: 'completed' });
  hub.clock.advance(5 * HOUR);
  const recent = hub.create();
  const ids = async (query: string) =>
    (await hub.api().get(`/api/requests?${query}`).expect(200)).body.data.map((r: any) => r.id);
  expect(await ids('sla=breached')).toEqual([late.id]);
  expect(await ids('sla=met')).toEqual([done.id]);
  expect(await ids('sla=on_track&priority=medium')).toEqual([recent.id]);
  expect(await ids('status=open')).toEqual([late.id, recent.id]);
  expect(await ids('status=open&assignee=unassigned')).toEqual([recent.id]);
  expect(await ids('assignee=1')).toEqual([late.id]);
  await hub.api().get('/api/requests?sla=bogus').expect(400);
  await hub.api().get('/api/requests?assignee=nobody').expect(400);
});
