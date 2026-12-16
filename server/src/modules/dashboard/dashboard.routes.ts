import { Router } from 'express';
import type { Db } from '../../db.js';
import { toIso, type Clock } from '../../shared/clock.js';
import { readDashboard } from './dashboard.repository.js';

export function dashboardRoutes(db: Db, now: Clock): Router {
  const router = Router();
  router.get('/', (_req, res) => {
    const generatedAt = toIso(now());
    res.json({ data: { generatedAt, ...readDashboard(db, generatedAt) } });
  });
  return router;
}
