import type { Db } from './db.js';

/**
 * Applied in order, each in its own transaction; `PRAGMA user_version` records how many have run.
 * Never edit one that has been released: append another. They only add tables, indexes and
 * nullable or defaulted columns, so version 1 of the application can still open an upgraded file.
 */
export const MIGRATIONS: string[] = [
  // 1. Original schema. IF NOT EXISTS adopts databases created before versions were recorded.
  `
CREATE TABLE IF NOT EXISTS team_members (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  priority      TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  status        TEXT NOT NULL CHECK (status IN ('new', 'in_progress', 'waiting_for_customer', 'completed')),
  contact_email TEXT,
  contact_phone TEXT,
  assignee_id   INTEGER REFERENCES team_members (id),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  CHECK (contact_email IS NOT NULL OR contact_phone IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_requests_status_priority ON requests (status, priority);

CREATE TABLE IF NOT EXISTS activity_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES requests (id),
  action     TEXT NOT NULL,
  details    TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_request ON activity_log (request_id);

CREATE TRIGGER IF NOT EXISTS activity_log_no_update BEFORE UPDATE ON activity_log
BEGIN SELECT RAISE(ABORT, 'activity_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS activity_log_no_delete BEFORE DELETE ON activity_log
BEGIN SELECT RAISE(ABORT, 'activity_log is append-only'); END;

CREATE TABLE IF NOT EXISTS integration_events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id        TEXT NOT NULL UNIQUE,
  request_id      INTEGER NOT NULL REFERENCES requests (id),
  event_type      TEXT NOT NULL,
  payload         TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'failed')),
  attempts        INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL,
  last_attempt_at TEXT,
  response_status INTEGER,
  last_error      TEXT
);
CREATE INDEX IF NOT EXISTS idx_integration_status ON integration_events (status);
`,

  // 2. SLA policies and persisted deadlines.
  `
CREATE TABLE sla_policies (
  priority           TEXT PRIMARY KEY CHECK (priority IN ('low', 'medium', 'high')),
  resolution_minutes INTEGER NOT NULL CHECK (resolution_minutes > 0),
  updated_at         TEXT NOT NULL
);
INSERT INTO sla_policies (priority, resolution_minutes, updated_at)
SELECT column1, column2, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  FROM (VALUES ('high', 240), ('medium', 1440), ('low', 4320));

ALTER TABLE requests ADD COLUMN completed_at TEXT;
ALTER TABLE requests ADD COLUMN sla_started_at TEXT;
ALTER TABLE requests ADD COLUMN sla_warn_at TEXT;
ALTER TABLE requests ADD COLUMN sla_due_at TEXT;
ALTER TABLE requests ADD COLUMN sla_breached_at TEXT;

-- Completion time comes from history. Requests finished before SLAs existed get no deadline, so
-- they are not judged against a commitment that did not exist.
UPDATE requests
   SET completed_at = COALESCE(
         (SELECT MAX(a.created_at) FROM activity_log a
           WHERE a.request_id = requests.id AND a.action = 'status_changed'
             AND json_extract(a.details, '$.to') = 'completed'),
         updated_at)
 WHERE status = 'completed';

-- Open requests are measured from creation, or from the last time they were reopened.
UPDATE requests
   SET sla_started_at = COALESCE(
         (SELECT MAX(a.created_at) FROM activity_log a
           WHERE a.request_id = requests.id AND a.action = 'status_changed'
             AND json_extract(a.details, '$.from') = 'completed'),
         created_at)
 WHERE status <> 'completed';
UPDATE requests
   SET sla_due_at = strftime('%Y-%m-%dT%H:%M:%fZ', sla_started_at, '+' ||
         (SELECT p.resolution_minutes FROM sla_policies p WHERE p.priority = requests.priority) || ' minutes'),
       sla_warn_at = strftime('%Y-%m-%dT%H:%M:%fZ', sla_started_at, '+' ||
         (SELECT p.resolution_minutes * 0.75 FROM sla_policies p WHERE p.priority = requests.priority) || ' minutes')
 WHERE sla_started_at IS NOT NULL;

CREATE INDEX idx_requests_sla_unbreached ON requests (sla_due_at) WHERE sla_breached_at IS NULL;
CREATE INDEX idx_requests_assignee ON requests (assignee_id, status);
`,

  // 3. Durable domain events, and the automation rules that react to them.
  `
CREATE TABLE domain_events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  type         TEXT NOT NULL CHECK (type IN ('request_created', 'request_status_changed', 'sla_breached')),
  request_id   INTEGER NOT NULL REFERENCES requests (id),
  created_at   TEXT NOT NULL,
  processed_at TEXT
);
CREATE INDEX idx_domain_events_unprocessed ON domain_events (id) WHERE processed_at IS NULL;

CREATE TABLE automation_rules (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  name                 TEXT NOT NULL,
  enabled              INTEGER NOT NULL CHECK (enabled IN (0, 1)),
  is_demo              INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  trigger_type         TEXT NOT NULL CHECK (trigger_type IN ('request_created', 'request_status_changed', 'sla_breached')),
  condition_priority   TEXT CHECK (condition_priority IN ('low', 'medium', 'high')),
  condition_status     TEXT CHECK (condition_status IN ('new', 'in_progress', 'waiting_for_customer', 'completed')),
  condition_assignment TEXT CHECK (condition_assignment IN ('assigned', 'unassigned')),
  action_type          TEXT NOT NULL CHECK (action_type IN ('smart_assign', 'assign_member', 'escalate_priority', 'create_alert')),
  action_member_id     INTEGER REFERENCES team_members (id),
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL,
  CHECK ((action_type = 'assign_member') = (action_member_id IS NOT NULL))
);

-- rule_id has no foreign key: history outlives a deleted rule, and AUTOINCREMENT never reuses its id.
-- The unique pair is what stops a rule from running twice for the same event.
CREATE TABLE automation_executions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  rule_id     INTEGER NOT NULL,
  rule_name   TEXT NOT NULL,
  event_id    INTEGER NOT NULL REFERENCES domain_events (id),
  request_id  INTEGER NOT NULL REFERENCES requests (id),
  trigger_type TEXT NOT NULL,
  action_type TEXT NOT NULL,
  result      TEXT NOT NULL CHECK (result IN ('success', 'skipped', 'failed')),
  reason      TEXT,
  error       TEXT,
  executed_at TEXT NOT NULL,
  UNIQUE (rule_id, event_id)
);

CREATE TABLE alerts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id   INTEGER NOT NULL REFERENCES requests (id),
  rule_id      INTEGER NOT NULL,
  rule_name    TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  created_at   TEXT NOT NULL
);
`,

  // 4. Webhook retries, claims and attempt history.
  `
ALTER TABLE integration_events ADD COLUMN next_attempt_at TEXT;
ALTER TABLE integration_events ADD COLUMN claim_expires_at TEXT;
CREATE INDEX idx_integration_next_attempt ON integration_events (next_attempt_at) WHERE next_attempt_at IS NOT NULL;

CREATE TABLE integration_attempts (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  integration_event_id INTEGER NOT NULL REFERENCES integration_events (id),
  attempt              INTEGER NOT NULL,
  source               TEXT NOT NULL CHECK (source IN ('initial', 'automatic', 'manual')),
  outcome              TEXT NOT NULL CHECK (outcome IN ('in_progress', 'delivered', 'failed', 'abandoned')),
  started_at           TEXT NOT NULL,
  finished_at          TEXT,
  response_status      INTEGER,
  error                TEXT,
  UNIQUE (integration_event_id, attempt)
);

-- Before this version each event had at most one attempt, so its history is fully known.
INSERT INTO integration_attempts
       (integration_event_id, attempt, source, outcome, started_at, finished_at, response_status, error)
SELECT id, 1, 'initial', status, last_attempt_at, last_attempt_at, response_status, last_error
  FROM integration_events
 WHERE attempts = 1 AND status <> 'pending' AND last_attempt_at IS NOT NULL;
`,
];

/** Brings any earlier database up to date without losing data. */
export function migrate(
  db: Db,
  transaction: <T>(db: Db, work: () => T) => T,
  migrations = MIGRATIONS,
): void {
  const version = () => Number(db.prepare('PRAGMA user_version').get()?.user_version);
  if (version() > migrations.length) {
    throw new Error(`The database uses schema version ${version()}; this application supports ${migrations.length}`);
  }
  for (let next = version(); next < migrations.length; next++) {
    transaction(db, () => {
      // Another process may have upgraded the file while this one waited for the write lock.
      if (version() > next) return;
      db.exec(migrations[next]!);
      db.exec(`PRAGMA user_version = ${next + 1}`);
    });
  }
}
