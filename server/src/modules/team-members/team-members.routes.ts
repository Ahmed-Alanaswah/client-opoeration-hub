import { Router } from 'express';
import type { Db } from '../../db.js';
import { listTeamMembers } from './team-members.repository.js';

export function teamMembersRoutes(db: Db): Router {
  const router = Router();
  router.get('/', (_req, res) => void res.json({ data: listTeamMembers(db) }));
  return router;
}
