import type { Db } from '../../db.js';

export interface TeamMember {
  id: number;
  name: string;
  role: string;
}

export interface MemberWorkload {
  id: number;
  name: string;
  activeRequests: number;
}

export function listTeamMembers(db: Db): TeamMember[] {
  return db.prepare('SELECT id, name, role FROM team_members ORDER BY name').all() as unknown as TeamMember[];
}

export function findTeamMember(db: Db, id: number): TeamMember | undefined {
  return db.prepare('SELECT id, name, role FROM team_members WHERE id = ?').get(id) as unknown as
    | TeamMember
    | undefined;
}

/** Active means not completed. Lightest workload first; equal workloads are ordered by id. */
export function listWorkloads(db: Db): MemberWorkload[] {
  return db
    .prepare(
      `SELECT t.id, t.name, COUNT(r.id) AS activeRequests
         FROM team_members t LEFT JOIN requests r ON r.assignee_id = t.id AND r.status <> 'completed'
        GROUP BY t.id
        ORDER BY activeRequests, t.id`,
    )
    .all() as unknown as MemberWorkload[];
}
