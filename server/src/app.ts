import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Express } from 'express';
import { listActivity } from './activity.js';
import { CLIENT_DIST } from './config.js';
import type { Db } from './db.js';
import { errorHandler, invalid, unknownRoute } from './errors.js';
import { deliver, listIntegrationEvents, type WebhookOptions } from './integrations.js';
import { createWebhookSimulator } from './mock-webhook.js';
import { createRequest, getRequest, listRequests, listTeamMembers, updateRequest } from './requests.js';
import {
  activityFilters,
  createRequestSchema,
  idParam,
  integrationFilters,
  requestFilters,
  updateRequestSchema,
} from './validation.js';

function parseId(raw: string): number {
  const result = idParam.safeParse(raw);
  if (!result.success) throw invalid([{ field: 'id', message: 'Request id must be a positive integer' }]);
  return result.data;
}

export function createApp(db: Db, webhook: WebhookOptions): Express {
  const app = express();
  const simulator = createWebhookSimulator();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/requests', (req, res) => {
    const request = createRequest(db, createRequestSchema.parse(req.body ?? {}));
    res.status(201).location(`/api/requests/${request.id}`).json({ data: request });
  });

  app.get('/api/requests', (req, res) => {
    res.json({ data: listRequests(db, requestFilters.parse(req.query)) });
  });

  app.get('/api/requests/:id', (req, res) => {
    res.json({ data: getRequest(db, parseId(req.params.id)) });
  });

  app.patch('/api/requests/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const patch = updateRequestSchema.parse(req.body ?? {});
    const { request, integrationEventId } = updateRequest(db, id, patch);
    // The update is committed at this point; delivery can only affect the `integration` field.
    const integration =
      integrationEventId === null ? null : await deliver(db, integrationEventId, webhook);
    res.json({ data: request, integration });
  });

  app.get('/api/team-members', (_req, res) => void res.json({ data: listTeamMembers(db) }));

  app.get('/api/activity', (req, res) => {
    res.json({ data: listActivity(db, activityFilters.parse(req.query)) });
  });

  app.get('/api/integrations', (req, res) => {
    res.json({ data: listIntegrationEvents(db, integrationFilters.parse(req.query)) });
  });

  app.use('/api/simulation', simulator.control);
  app.use('/mock/webhook', simulator.endpoint);

  if (existsSync(join(CLIENT_DIST, 'index.html'))) app.use(express.static(CLIENT_DIST));
  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
