import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './migrations.js';

export type Db = DatabaseSync;

/** Opens the database, creating the file and team members when missing and upgrading the schema. */
export function openDatabase(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  migrate(db, transaction);

  const addMember = db.prepare('INSERT OR IGNORE INTO team_members (id, name, role) VALUES (?, ?, ?)');
  addMember.run(1, 'Sara Haddad', 'Operations Lead');
  addMember.run(2, 'Omar Khalil', 'Support Engineer');
  addMember.run(3, 'Lina Mansour', 'Account Manager');
  addMember.run(4, 'Daniel Reyes', 'Implementation Specialist');
  return db;
}

const openTransactions = new WeakMap<Db, number>();

/**
 * Runs `work` atomically. It must be synchronous: awaiting inside would hold the
 * transaction open and let other requests run statements within it.
 *
 * A nested call becomes a savepoint, so a service can be reused inside a larger transaction and
 * its failure undoes only its own writes.
 */
export function transaction<T>(db: Db, work: () => T): T {
  const depth = openTransactions.get(db) ?? 0;
  const savepoint = `nested_${depth}`;
  db.exec(depth === 0 ? 'BEGIN IMMEDIATE' : `SAVEPOINT ${savepoint}`);
  openTransactions.set(db, depth + 1);
  try {
    const result = work();
    db.exec(depth === 0 ? 'COMMIT' : `RELEASE ${savepoint}`);
    return result;
  } catch (err) {
    // Node 22.13–22.15 do not expose isTransaction. Attempt rollback on those versions.
    if (db.isTransaction !== false) {
      try {
        db.exec(depth === 0 ? 'ROLLBACK' : `ROLLBACK TO ${savepoint}; RELEASE ${savepoint}`);
      } catch (rollbackError) {
        console.error('[database] rollback failed', rollbackError);
      }
    }
    throw err;
  } finally {
    openTransactions.set(db, depth);
  }
}
