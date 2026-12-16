import { Router } from 'express';
import type { Clock } from '../../shared/clock.js';
import { createRequestsController } from './requests.controller.js';
import type { RequestService } from './requests.service.js';

export function requestsRoutes(requests: RequestService, now: Clock): Router {
  const controller = createRequestsController(requests, now);
  const router = Router();
  router.post('/', controller.create);
  router.get('/', controller.list);
  router.get('/:id', controller.get);
  router.patch('/:id', controller.update);
  router.post('/:id/smart-assign', controller.smartAssign);
  return router;
}
