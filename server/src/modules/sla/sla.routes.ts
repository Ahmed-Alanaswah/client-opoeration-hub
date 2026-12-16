import { Router } from 'express';
import { slaPoliciesSchema } from './sla.schemas.js';
import type { SlaService } from './sla.service.js';

export function slaRoutes(sla: SlaService): Router {
  const router = Router();
  router.get('/policies', (_req, res) => void res.json({ data: sla.policies() }));
  router.put('/policies', (req, res) => {
    res.json({ data: sla.updatePolicies(slaPoliciesSchema.parse(req.body ?? {})) });
  });
  return router;
}
