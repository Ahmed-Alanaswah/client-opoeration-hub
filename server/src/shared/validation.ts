import { z } from 'zod';
import { invalid } from './errors.js';

export const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const oneOf = <const T extends readonly [string, ...string[]]>(label: string, values: T) =>
  z.enum(values, { error: `${label} must be one of: ${values.join(', ')}` });

export const positiveId = z.number().int().positive();
export const idFromQuery = z.coerce.number().int().positive();
export const listLimit = z.coerce.number().int().min(1).max(500).default(200);

export function parseId(raw: unknown, label: string): number {
  const result = idFromQuery.safeParse(raw);
  if (!result.success) throw invalid([{ field: 'id', message: `${label} id must be a positive integer` }]);
  return result.data;
}
