import { afterEach, describe, expect, it, vi } from 'vitest';
import { openDatabase, transaction, type Db } from '../src/db.js';
import { migrate, MIGRATIONS } from '../src/migrations.js';
import { seedDemoData } from '../src/seed.js';
import { createBackgroundWorker } from '../src/workers/background-worker.js';
import { startHub, temporaryDatabase } from './helpers.js';
import { DatabaseSync } from 'node:sqlite';

it('rejects cross-site browser writes while accepting same-origin writes', async () => {
  const hub = await startHub();
  try {
    const { id } = hub.create();
    await hub.api().post(`/api/requests/${id}/smart-assign`).set('Sec-Fetch-Site', 'cross-site').expect(403);
    expect(hub.requests.get(id).assignee).toBeNull();
    await hub.api().post(`/api/requests/${id}/smart-assign`).set('Sec-Fetch-Site', 'same-origin').expect(200);
    expect(hub.requests.get(id).assignee?.id).toBe(1);
  } finally {
    await hub.stop();
  }
});

describe('database upgrade', () => {
  /** A file exactly as version 1 left it: original tables and no recorded schema version. */
  function versionOneDatabase(path: string): Db {
    const db = new DatabaseSync(path);
    migrate(db, transaction, MIGRATIONS.slice(0, 1));
    db.exec(`PRAGMA user_version = 0;
      INSERT INTO team_members VALUES (1, 'Sara Haddad', 'Operations Lead');
      INSERT INTO requests VALUES
        (1, 'A', 'Open', 'd', 'high', 'new', 'a@a.example', NULL, 1, '2026-02-01T00:00:00.000Z', '2026-02-01T00:00:00.000Z'),
        (2, 'B', 'Done', 'd', 'low', 'completed', 'b@b.example', NULL, NULL, '2026-02-01T00:00:00.000Z', '2026-02-09T00:00:00.000Z'),
        (3, 'C', 'Reopened', 'd', 'medium', 'in_progress', 'c@c.example', NULL, NULL, '2026-02-01T00:00:00.000Z', '2026-02-03T00:00:00.000Z');
      INSERT INTO activity_log (request_id, action, details, created_at) VALUES
        (2, 'status_changed', '{"from":"new","to":"completed"}', '2026-02-02T00:00:00.000Z'),
        (3, 'status_changed', '{"from":"completed","to":"in_progress"}', '2026-02-03T00:00:00.000Z');
      INSERT INTO integration_events VALUES
        (1, 'uuid-1', 2, 'request.status_changed', '{}', 'failed', 1, '2026-02-02T00:00:00.000Z', '2026-02-02T00:00:00.000Z', 503, 'Endpoint responded with HTTP 503');`);
    return db;
  }

  it('keeps existing records and gives them truthful deadlines', async () => {
    const file = temporaryDatabase();
    versionOneDatabase(file.path).close();
    const hub = await startHub({ path: file.path });
    const [open, done, reopened] = [1, 2, 3].map((id) => hub.requests.get(id));
    expect(open).toMatchObject({
      title: 'Open',
      assignee: { id: 1 },
      sla: { dueAt: '2026-02-01T04:00:00.000Z', warnAt: '2026-02-01T03:00:00.000Z', status: 'breached' },
    });
    expect(done).toMatchObject({ completedAt: '2026-02-02T00:00:00.000Z', sla: null });
    expect(reopened?.sla).toMatchObject({ dueAt: '2026-02-04T00:00:00.000Z' });

    // An old failure is kept as it was: shown with its attempt, not re-sent without being asked.
    await hub.worker.runOnce();
    expect((await hub.events())[0]).toMatchObject({ status: 'failed', attempts: 1, finalFailure: true });
    expect(hub.integrations.attempts(1)).toMatchObject([{ attempt: 1, outcome: 'failed', responseStatus: 503 }]);
    expect(() => hub.db.exec('DELETE FROM activity_log')).toThrow('append-only');

    await hub.stop();
    openDatabase(file.path).close(); // Opening again changes nothing.
    file.remove();
  });

  it('leaves the database untouched when a migration fails', () => {
    const db = new DatabaseSync(':memory:');
    const broken = [...MIGRATIONS.slice(0, 1), 'CREATE TABLE half_done (id INTEGER); SELECT * FROM missing;'];
    expect(() => migrate(db, transaction, broken)).toThrow('missing');
    expect(db.prepare('PRAGMA user_version').get()?.user_version).toBe(1);
    expect(db.prepare(`SELECT 1 FROM sqlite_schema WHERE name = 'half_done'`).get()).toBeUndefined();
    db.close();
  });

  it('seeds labelled demonstration rules once', async () => {
    const hub = await startHub();
    seedDemoData(hub.db, hub);
    expect(hub.automations.rules().map((r) => [r.isDemo, r.enabled])).toEqual([
      [true, true],
      [true, false],
      [true, false],
    ]);
    for (const { id } of hub.automations.rules()) hub.automations.remove(id);
    seedDemoData(hub.db, hub);
    expect(hub.automations.rules()).toEqual([]);
    await hub.stop();
  });
});

it('undoes only the inner work when a nested transaction fails', () => {
  const db = openDatabase(':memory:');
  const add = (id: number) => db.prepare('INSERT INTO team_members VALUES (?, ?, ?)').run(id, `m${id}`, 'r');
  transaction(db, () => {
    add(10);
    expect(() =>
      transaction(db, () => {
        add(11);
        throw new Error('inner');
      }),
    ).toThrow('inner');
  });
  expect(db.prepare('SELECT id FROM team_members WHERE id >= 10').all()).toEqual([{ id: 10 }]);
  db.close();
});

describe('background worker', () => {
  afterEach(() => void vi.useRealTimers());

  it('does not overlap cycles, survives failing jobs and waits for work when stopping', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let active = 0;
    let peak = 0;
    let finished = 0;
    const worker = createBackgroundWorker(
      [
        {
          name: 'broken',
          run: () => {
            throw new Error('boom');
          },
        },
        {
          name: 'slow',
          run: async () => {
            peak = Math.max(peak, ++active);
            await new Promise((done) => setTimeout(done, 500));
            active--;
            finished++;
          },
        },
      ],
      100,
    );
    worker.start();
    await vi.advanceTimersByTimeAsync(700);
    expect([finished, active, peak]).toEqual([1, 1, 1]);
    const stopped = worker.stop();
    await vi.advanceTimersByTimeAsync(500);
    await stopped;
    expect([finished, active]).toEqual([2, 0]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(finished).toBe(2);
  });
});
