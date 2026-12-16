import { Router } from 'express';
import { createIntegrationsController } from './integrations.controller.js';
import type { IntegrationService } from './integrations.service.js';

export function integrationsRoutes(integrations: IntegrationService): Router {
  const controller = createIntegrationsController(integrations);
  const router = Router();
  router.get('/', controller.list);
  router.get('/:id/attempts', controller.listAttempts);
  router.post('/:id/retry', controller.retry);
  return router;
}
