import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

const SCHEMA = `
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
`;

/** Opens the database, creating the file, schema and team members when missing. */
export function openDatabase(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(SCHEMA);

  const addMember = db.prepare('INSERT OR IGNORE INTO team_members (id, name, role) VALUES (?, ?, ?)');
  addMember.run(1, 'Sara Haddad', 'Operations Lead');
  addMember.run(2, 'Omar Khalil', 'Support Engineer');
  addMember.run(3, 'Lina Mansour', 'Account Manager');
  addMember.run(4, 'Daniel Reyes', 'Implementation Specialist');
  return db;
}

/**
 * Runs `work` atomically. It must be synchronous: awaiting inside would hold the
 * transaction open and let other requests run statements within it.
 */
export function transaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    // Node 22.13–22.15 do not expose isTransaction. Attempt rollback on those versions.
    if (db.isTransaction !== false) {
      try {
        db.exec('ROLLBACK');
      } catch (rollbackError) {
        console.error('[database] rollback failed', rollbackError);
      }
    }
    throw err;
  }
}
