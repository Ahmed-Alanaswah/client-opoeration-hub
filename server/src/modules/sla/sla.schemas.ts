import { z } from 'zod';

const MAX_MINUTES = 365 * 24 * 60;

const minutes = z
  .number({ error: 'Enter the allowed time in minutes' })
  .int('Use whole minutes')
  .min(1, 'Allow at least 1 minute')
  .max(MAX_MINUTES, 'Allow at most 365 days');

export const slaPoliciesSchema = z.strictObject({ high: minutes, medium: minutes, low: minutes });
export type SlaPoliciesInput = z.infer<typeof slaPoliciesSchema>;
