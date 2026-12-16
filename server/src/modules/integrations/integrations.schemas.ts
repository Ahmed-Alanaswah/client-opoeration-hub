import { z } from 'zod';
import { listLimit, oneOf } from '../../shared/validation.js';

export const INTEGRATION_STATUSES = ['pending', 'delivered', 'failed'] as const;
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];

export const integrationFilters = z.object({
  status: oneOf('Status', INTEGRATION_STATUSES).optional(),
  limit: listLimit,
});
export type IntegrationFilters = z.infer<typeof integrationFilters>;
