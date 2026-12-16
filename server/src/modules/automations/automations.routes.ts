import { Router } from 'express';
import { createAutomationsController } from './automations.controller.js';
import type { AutomationService } from './automations.service.js';

export function automationsRoutes(automations: AutomationService): Router {
  const controller = createAutomationsController(automations);
  const router = Router();
  router.get('/rules', controller.listRules);
  router.post('/rules', controller.createRule);
  router.put('/rules/:id', controller.replaceRule);
  router.patch('/rules/:id', controller.toggleRule);
  router.delete('/rules/:id', controller.deleteRule);
  router.get('/executions', controller.listExecutions);
  return router;
}
