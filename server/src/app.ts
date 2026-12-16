import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Express } from 'express';
import { CLIENT_DIST } from './config.js';
import type { Db } from './db.js';
import { errorHandler, unknownRoute } from './middleware/errors.js';
import { activityRoutes } from './modules/activity/activity.routes.js';
import { automationsRoutes } from './modules/automations/automations.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { integrationsRoutes } from './modules/integrations/integrations.routes.js';
import type { WebhookOptions } from './modules/integrations/webhook-client.js';
import { createWebhookSimulator } from './modules/integrations/webhook-simulator.js';
import { requestsRoutes } from './modules/requests/requests.routes.js';
import { slaRoutes } from './modules/sla/sla.routes.js';
import { teamMembersRoutes } from './modules/team-members/team-members.routes.js';
import { createServices, type Services } from './services.js';
import { AppError } from './shared/errors.js';

/** Background jobs are not started here, so tests decide when time-driven work happens. */
export function createApp(
  db: Db,
  webhook: WebhookOptions,
  services: Services = createServices(db, { webhook }),
): Express {
  const app = express();
  const simulator = createWebhookSimulator();
  app.disable('x-powered-by');
  app.use('/api', (req, _res, next) => {
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && req.get('Sec-Fetch-Site') === 'cross-site') {
      throw new AppError(403, 'CROSS_SITE_REQUEST', 'Cross-site browser writes are forbidden');
    }
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/requests', requestsRoutes(services.requests, services.now));
  app.use('/api/team-members', teamMembersRoutes(db));
  app.use('/api/activity', activityRoutes(db));
  app.use('/api/integrations', integrationsRoutes(services.integrations));
  app.use('/api/sla', slaRoutes(services.sla));
  app.use('/api/automations', automationsRoutes(services.automations));
  app.use('/api/dashboard', dashboardRoutes(db, services.now));
  app.use('/api/simulation', simulator.control);
  app.use('/mock/webhook', simulator.endpoint);

  if (existsSync(join(CLIENT_DIST, 'index.html'))) app.use(express.static(CLIENT_DIST));
  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
