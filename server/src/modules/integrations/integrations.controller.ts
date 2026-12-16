import type { RequestHandler } from 'express';
import { parseId } from '../../shared/validation.js';
import { integrationFilters } from './integrations.schemas.js';
import type { IntegrationService } from './integrations.service.js';

export function createIntegrationsController(integrations: IntegrationService) {
  const list: RequestHandler = (req, res) => {
    res.json({ data: integrations.list(integrationFilters.parse(req.query)) });
  };

  const listAttempts: RequestHandler = (req, res) => {
    res.json({ data: integrations.attempts(parseId(req.params.id, 'Event')) });
  };

  /** Answers 200 whatever the endpoint replied; `data.status` holds the outcome. */
  const retry: RequestHandler = async (req, res) => {
    res.json({ data: await integrations.retry(parseId(req.params.id, 'Event')) });
  };

  return { list, listAttempts, retry };
}
