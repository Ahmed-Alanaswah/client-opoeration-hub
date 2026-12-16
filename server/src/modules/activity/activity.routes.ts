import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../../db.js';
import { idFromQuery, listLimit } from '../../shared/validation.js';
import { listActivity } from './activity.repository.js';

const activityFilters = z.object({ requestId: idFromQuery.optional(), limit: listLimit });

/** Read-only, with no business rules, so it needs neither a controller nor a service. */
export function activityRoutes(db: Db): Router {
  const router = Router();
  router.get('/', (req, res) => void res.json({ data: listActivity(db, activityFilters.parse(req.query)) }));
  return router;
}
