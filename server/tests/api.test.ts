import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase, type Db } from '../src/db.js';

const TIMEOUT_MS = 250;
const valid = {
  customerName: 'Acme Ltd',
  title: 'Cannot log in',
  description: 'Password reset email never arrives.',
  contactEmail: 'it@acme.example',
};

/**
 * The app listens on a real port and the webhook points back at it, so every delivery in
 * these tests is a genuine HTTP call to the simulator.
 */
let db: Db;
let server: Server;
let baseUrl: string;

async function start(databasePath = ':memory:', webhookUrl?: string) {
  db = openDatabase(databasePath);
  const webhook = { url: '', timeoutMs: TIMEOUT_MS };
  server = createServer(createApp(db, webhook)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  webhook.url = webhookUrl ?? `${baseUrl}/mock/webhook`;
}

async function stop() {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  db.close();
}

beforeEach(() => start());
afterEach(stop);

const api = () => request(baseUrl);
const create = async (overrides: object = {}) =>
  (await api().post('/api/requests').send({ ...valid, ...overrides }).expect(201)).body.data;
const patch = (id: number, body: object) => api().patch(`/api/requests/${id}`).send(body);
const simulate = (mode: string) => api().put('/api/simulation').send({ mode }).expect(200);
const events = async () => (await api().get('/api/integrations').expect(200)).body.data;
const actions = async (id: number) =>
  (await api().get(`/api/activity?requestId=${id}`).expect(200)).body.data.map(
    (entry: { action: string }) => entry.action,
  );

describe('request intake', () => {
  it('creates a request with defaults and records its creation', async () => {
    const created = await create();
    expect(created).toMatchObject({ ...valid, status: 'new', priority: 'medium', assignee: null });
    expect(created.createdAt).toBe(created.updatedAt);
    expect(await actions(created.id)).toEqual(['request_created']);
    expect(await events()).toEqual([]);
  });

  it.each([
    ['missing customer', { customerName: undefined }, 'customerName'],
    ['blank title', { title: '   ' }, 'title'],
    ['unknown priority', { priority: 'urgent' }, 'priority'],
    ['malformed email', { contactEmail: 'nope' }, 'contactEmail'],
    ['malformed phone', { contactPhone: '-------' }, 'contactPhone'],
    ['no contact method', { contactEmail: '' }, 'contactEmail'],
    ['unknown assignee', { assigneeId: 999 }, 'assigneeId'],
  ])('rejects %s and stores nothing', async (_name, overrides, field) => {
    const res = await api().post('/api/requests').send({ ...valid, ...overrides }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
    expect((await api().get('/api/requests')).body.data).toEqual([]);
  });

  it('rejects a client-supplied status, malformed JSON and unknown ids consistently', async () => {
    await api().post('/api/requests').send({ ...valid, status: 'completed' }).expect(400);
    const malformed = await api()
      .post('/api/requests')
      .set('content-type', 'application/json')
      .send('{oops')
      .expect(400);
    expect(malformed.body.error.code).toBe('BAD_REQUEST');
    expect((await patch(999, { status: 'completed' }).expect(404)).body.error.code).toBe('NOT_FOUND');
    await api().get('/api/requests/abc').expect(400);
  });

  it('keeps requests after the database is closed and reopened', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hub-'));
    const file = join(dir, 'hub.db');
    await stop();
    await start(file);
    const created = await create();
    await stop();
    await start(file);
    expect((await api().get(`/api/requests/${created.id}`).expect(200)).body.data).toEqual(created);
    await stop();
    rmSync(dir, { recursive: true });
    await start();
  });
});

describe('request management', () => {
  it('assigns, reassigns and unassigns, rejecting unknown team members', async () => {
    const { id } = await create();
    expect((await patch(id, { assigneeId: 1 }).expect(200)).body.data.assignee.id).toBe(1);
    expect((await patch(id, { assigneeId: 2 }).expect(200)).body.data.assignee.id).toBe(2);
    await patch(id, { assigneeId: 999 }).expect(400);
    expect((await api().get(`/api/requests/${id}`)).body.data.assignee.id).toBe(2);
    expect((await patch(id, { assigneeId: null }).expect(200)).body.data.assignee).toBeNull();
    expect((await actions(id)).filter((a: string) => a === 'assignment_changed')).toHaveLength(3);
    expect(await events()).toEqual([]);
  });

  it('records the old and new values of edited fields', async () => {
    const { id } = await create();
    await patch(id, { title: 'Login broken', priority: 'high' }).expect(200);
    const { data } = (await api().get(`/api/activity?requestId=${id}`)).body;
    expect(data[0]).toMatchObject({ action: 'priority_changed', details: { from: 'medium', to: 'high' } });
    expect(data[1].details.changes).toEqual([
      { field: 'title', from: 'Cannot log in', to: 'Login broken' },
    ]);
  });

  it('rejects removing the last contact method', async () => {
    const { id } = await create();
    await patch(id, { contactEmail: '' }).expect(400);
    await patch(id, { contactEmail: '', contactPhone: '+1 555 010 0100' }).expect(200);
  });

  it('filters by status and priority, listing high priority first', async () => {
    const low = await create({ priority: 'low' });
    const high = await create({ priority: 'high' });
    await patch(low.id, { status: 'completed' }).expect(200);
    const ids = async (query: string) =>
      (await api().get(`/api/requests${query}`).expect(200)).body.data.map((r: { id: number }) => r.id);
    expect(await ids('')).toEqual([high.id, low.id]);
    expect(await ids('?status=completed')).toEqual([low.id]);
    expect(await ids('?status=completed&priority=high')).toEqual([]);
    await api().get('/api/requests?status=bogus').expect(400);
  });
});

describe('external notification', () => {
  it('delivers one event per status change', async () => {
    const { id } = await create();
    const res = await patch(id, { status: 'in_progress' }).expect(200);
    expect(res.body.integration).toMatchObject({ status: 'delivered', error: null });
    const [event, ...others] = await events();
    expect(others).toEqual([]);
    expect(event).toMatchObject({ requestId: id, status: 'delivered', attempts: 1, responseStatus: 200 });
    expect(event.payload.request).toMatchObject({ previousStatus: 'new', status: 'in_progress' });
    expect(await actions(id)).toEqual(['integration_delivered', 'status_changed', 'request_created']);
  });

  it('keeps the status change when the webhook fails, and records the failure', async () => {
    const { id } = await create();
    await simulate('failure');
    const res = await patch(id, { status: 'in_progress' }).expect(200);
    expect(res.body.data.status).toBe('in_progress');
    expect(res.body.integration).toMatchObject({ status: 'failed' });

    expect((await api().get(`/api/requests/${id}`)).body.data.status).toBe('in_progress');
    const [event] = await events();
    expect(event).toMatchObject({ requestId: id, status: 'failed', attempts: 1, responseStatus: 503 });
    expect(event.lastError).toContain('503');
    expect(event.lastAttemptAt).not.toBeNull();
    expect(await actions(id)).toEqual(['integration_failed', 'status_changed', 'request_created']);
  });

  it('stops waiting when the webhook does not answer in time', async () => {
    const { id } = await create();
    await simulate('timeout');
    const startedAt = Date.now();
    const res = await patch(id, { status: 'completed' }).expect(200);
    expect(Date.now() - startedAt).toBeLessThan(TIMEOUT_MS + 2000);
    expect(res.body.integration).toMatchObject({ status: 'failed', error: 'No response within 250 ms' });
    expect((await api().get(`/api/requests/${id}`)).body.data.status).toBe('completed');
  });

  it('keeps the status change when the endpoint is unreachable', async () => {
    // Reserve a port and release it, so nothing is listening there.
    const unused = createServer().listen(0, '127.0.0.1');
    await once(unused, 'listening');
    const { port } = unused.address() as AddressInfo;
    await new Promise((done) => unused.close(done));
    await stop();
    await start(':memory:', `http://127.0.0.1:${port}/`);
    const { id } = await create();
    const res = await patch(id, { status: 'completed' }).expect(200);
    expect(res.body.integration.status).toBe('failed');
    expect(res.body.integration.error).toContain('ECONNREFUSED');
    expect(res.body.data.status).toBe('completed');
  });

  it('creates no event or history when the status is unchanged', async () => {
    const created = await create();
    const res = await patch(created.id, { status: 'new' }).expect(200);
    expect(res.body).toEqual({ data: created, integration: null });
    expect(await events()).toEqual([]);
    expect(await actions(created.id)).toEqual(['request_created']);
  });

  it('commits the pending event before attempting delivery', async () => {
    const { id } = await create();
    await simulate('timeout');
    const inFlight = patch(id, { status: 'in_progress' }).then((res) => res);
    await expect.poll(async () => (await events())[0]?.status, { interval: 10 }).toBe('pending');
    expect((await api().get(`/api/requests/${id}`)).body.data.status).toBe('in_progress');
    await inFlight;
    expect((await events())[0].status).toBe('failed');
  });
});

describe('data integrity', () => {
  it('rolls back the request and its history when the event cannot be stored', async () => {
    const { id } = await create();
    db.exec('DROP TABLE integration_events');
    await patch(id, { status: 'completed' }).expect(500);
    expect((await api().get(`/api/requests/${id}`)).body.data.status).toBe('new');
    expect(await actions(id)).toEqual(['request_created']);
  });

  it('refuses to alter or delete history, even from SQL', async () => {
    await create();
    expect(() => db.exec(`UPDATE activity_log SET action = 'x'`)).toThrow('append-only');
    expect(() => db.exec('DELETE FROM activity_log')).toThrow('append-only');
  });
});
