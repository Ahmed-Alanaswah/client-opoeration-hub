import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HOUR, startHub, type Hub } from './helpers.js';

let hub: Hub;
beforeEach(async () => void (hub = await startHub()));
afterEach(() => hub.stop());

const any = { priority: null, status: null, assignment: null };
const results = async () => (await hub.executions()).reverse().map((x) => [x.result, x.reason]);

describe('smart assignment', () => {
  it('chooses the lowest active workload and ignores completed requests', async () => {
    for (const assigneeId of [1, 1, 2, 3, 4]) hub.create({ assigneeId });
    const finished = hub.create({ assigneeId: 2 });
    const alsoFinished = hub.create({ assigneeId: 3 });
    await hub.requests.update(finished.id, { status: 'completed' });
    await hub.requests.update(alsoFinished.id, { status: 'completed' });
    hub.create({ assigneeId: 2 });
    hub.create({ assigneeId: 4 });
    // Active work is now 2, 2, 1, 2, so member 3 is lightest.
    const { id } = hub.create();
    const res = await hub.api().post(`/api/requests/${id}/smart-assign`).expect(200);
    expect(res.body.data.assignee.id).toBe(3);
  });

  it('breaks ties by the lowest id and records the explanation', async () => {
    hub.create({ assigneeId: 1 });
    const { id } = hub.create();
    expect(hub.requests.smartAssign(id).assignee?.id).toBe(2);
    expect((await hub.activity(id))[0]).toMatchObject({
      action: 'assignment_changed',
      details: {
        from: null,
        to: 'Omar Khalil',
        source: 'smart_assign',
        decision: {
          strategy: 'lowest_active_workload',
          memberId: 2,
          activeRequests: 0,
          tieBroken: true,
          candidates: [
            { id: 2, activeRequests: 0 },
            { id: 3, activeRequests: 0 },
            { id: 4, activeRequests: 0 },
            { id: 1, activeRequests: 1 },
          ],
        },
      },
    });
  });

  it('refuses to replace an assignee, touch completed work or assign to an empty team', async () => {
    const attempt = async (id: number) =>
      (await hub.api().post(`/api/requests/${id}/smart-assign`).expect(409)).body.error.code;
    const manual = hub.create({ assigneeId: 4 });
    expect(await attempt(manual.id)).toBe('ALREADY_ASSIGNED');
    expect(hub.requests.get(manual.id).assignee?.id).toBe(4);

    const { id } = hub.create();
    await hub.requests.update(id, { status: 'completed' });
    expect(await attempt(id)).toBe('REQUEST_COMPLETED');

    await hub.requests.update(manual.id, { assigneeId: null });
    hub.db.exec('DELETE FROM team_members');
    expect(await attempt(manual.id)).toBe('NO_ELIGIBLE_MEMBERS');
    await hub.api().post('/api/requests/999/smart-assign').expect(404);
  });
});

describe('rule management', () => {
  const rule = {
    name: 'Assign urgent work',
    trigger: 'request_created',
    conditions: { priority: 'high' },
    action: { type: 'assign_member', memberId: 2 },
  };

  it('creates, edits, disables and deletes a rule', async () => {
    const { data } = (await hub.api().post('/api/automations/rules').send(rule).expect(201)).body;
    expect(data).toMatchObject({ ...rule, enabled: true, isDemo: false, conditions: { status: null } });
    const path = `/api/automations/rules/${data.id}`;
    const edited = { ...rule, name: 'Renamed', action: { type: 'smart_assign' } };
    expect((await hub.api().put(path).send(edited).expect(200)).body.data).toMatchObject(edited);
    expect((await hub.api().patch(path).send({ enabled: false }).expect(200)).body.data.enabled).toBe(false);
    hub.create({ priority: 'high' });
    expect(await hub.executions()).toEqual([]);
    await hub.api().delete(path).expect(204);
    await hub.api().delete(path).expect(404);
    expect((await hub.api().get('/api/automations/rules')).body.data).toEqual([]);
  });

  it.each([
    ['a blank name', { name: ' ' }, 'name'],
    ['an unknown trigger', { trigger: 'request_deleted' }, 'trigger'],
    ['an unknown condition', { conditions: { customer: 'Acme' } }, 'conditions'],
    ['an unknown action', { action: { type: 'run_script', code: 'process.exit()' } }, 'action.type'],
    ['extra action data', { action: { type: 'create_alert', sql: 'DROP TABLE requests' } }, 'action'],
    ['a missing member', { action: { type: 'assign_member' } }, 'action.memberId'],
    ['a member that does not exist', { action: { type: 'assign_member', memberId: 99 } }, 'action.memberId'],
    ['assigning assigned requests', { conditions: { assignment: 'assigned' } }, 'conditions.assignment'],
    ['escalating high priority', { action: { type: 'escalate_priority' } }, 'conditions.priority'],
    ['a new request that is not new', { conditions: { status: 'in_progress' } }, 'conditions.status'],
  ])('rejects %s', async (_name, change, field) => {
    const res = await hub.api().post('/api/automations/rules').send({ ...rule, ...change }).expect(400);
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
    expect(hub.automations.rules()).toEqual([]);
  });
});

describe('rule execution', () => {
  it('assigns on creation and returns the result to the caller', async () => {
    const rule = hub.addRule({
      name: 'Balance',
      trigger: 'request_created',
      conditions: { ...any, priority: 'high', assignment: 'unassigned' },
      action: { type: 'smart_assign' },
    });
    const res = await hub.api().post('/api/requests').send({ ...validBody, priority: 'high' }).expect(201);
    expect(res.body.data.assignee.id).toBe(1);
    expect((await hub.activity(res.body.data.id))[0]).toMatchObject({
      action: 'assignment_changed',
      details: { source: 'automation', ruleId: rule.id, ruleName: 'Balance', decision: { memberId: 1 } },
    });
    hub.create({ priority: 'low' });
    expect(await results()).toEqual([
      ['success', null],
      ['skipped', 'conditions_not_met'],
    ]);
  });

  it('never replaces a manual assignment', async () => {
    hub.addRule({ trigger: 'request_created', action: { type: 'assign_member', memberId: 2 } });
    hub.addRule({ trigger: 'request_status_changed', action: { type: 'smart_assign' } });
    const { id } = hub.create({ assigneeId: 4 });
    await hub.requests.update(id, { status: 'in_progress' });
    expect(hub.requests.get(id).assignee?.id).toBe(4);
    expect(await results()).toEqual([
      ['skipped', 'already_assigned'],
      ['skipped', 'already_assigned'],
    ]);
  });

  it('runs rules in creation order and lets the first of two conflicting rules win', async () => {
    hub.addRule({ trigger: 'request_created', action: { type: 'assign_member', memberId: 3 } });
    hub.addRule({ trigger: 'request_created', action: { type: 'assign_member', memberId: 2 } });
    hub.addRule({ trigger: 'request_created', action: { type: 'escalate_priority' } });
    // Sees the priority as the previous rule left it.
    hub.addRule({
      trigger: 'request_created',
      conditions: { ...any, priority: 'high' },
      action: { type: 'create_alert' },
    });
    expect(hub.create()).toMatchObject({ priority: 'high', assignee: { id: 3 } });
    expect(await results()).toEqual([
      ['success', null],
      ['skipped', 'already_assigned'],
      ['success', null],
      ['success', null],
    ]);
  });

  it('does not start further rules from its own actions', async () => {
    hub.addRule({ trigger: 'sla_breached', action: { type: 'escalate_priority' } });
    hub.addRule({ trigger: 'sla_breached', action: { type: 'smart_assign' } });
    const { id } = hub.create({ priority: 'low' });
    hub.clock.advance(73 * HOUR);
    for (let cycle = 0; cycle < 5; cycle++) await hub.worker.runOnce();
    expect(hub.requests.get(id)).toMatchObject({ priority: 'high', assignee: { id: 1 } });
    expect(await hub.executions()).toHaveLength(2);
    expect(hub.db.prepare('SELECT COUNT(*) AS n FROM domain_events').get()?.n).toBe(2);
  });

  it('does not repeat an effect when an event is handled again after a crash', async () => {
    hub.addRule({ trigger: 'request_created', action: { type: 'create_alert' } });
    const { id } = hub.create();
    // As if the process stopped after the rule ran but before the event was marked as processed.
    hub.db.exec('UPDATE domain_events SET processed_at = NULL');
    await hub.worker.runOnce();
    expect(await hub.executions()).toHaveLength(1);
    expect(hub.db.prepare('SELECT COUNT(*) AS n FROM domain_events WHERE processed_at IS NULL').get()?.n).toBe(0);
    expect((await hub.activity(id)).filter((e) => e.action === 'alert_created')).toHaveLength(1);
  });

  it('records a failed action, undoes it, and still runs the other rules', async () => {
    hub.addRule({ name: 'Broken', trigger: 'request_created', action: { type: 'assign_member', memberId: 2 } });
    hub.addRule({ trigger: 'request_created', action: { type: 'create_alert' } });
    hub.db.exec(`CREATE TRIGGER block BEFORE INSERT ON activity_log WHEN NEW.action = 'assignment_changed'
                 BEGIN SELECT RAISE(ABORT, 'simulated fault'); END`);
    const request = hub.create();
    expect(request.assignee).toBeNull();
    const [alert, broken] = await hub.executions();
    expect(broken).toMatchObject({ ruleName: 'Broken', result: 'failed' });
    expect(broken.error).toContain('simulated fault');
    expect(alert.result).toBe('success');
    expect((await hub.activity(request.id)).map((e) => e.action)).toContain('automation_failed');
  });

  it('keeps history after its rule is deleted', async () => {
    const { id } = hub.addRule({ name: 'Gone', trigger: 'request_created', action: { type: 'create_alert' } });
    hub.create();
    hub.automations.remove(id);
    expect((await hub.executions())[0]).toMatchObject({ ruleName: 'Gone', result: 'success' });
  });
});

const validBody = {
  customerName: 'Acme Ltd',
  title: 'Cannot log in',
  description: 'Reset email never arrives.',
  contactEmail: 'it@acme.example',
};
