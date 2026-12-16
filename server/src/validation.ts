import { z } from 'zod';
import { INTEGRATION_STATUSES, PRIORITIES, STATUSES } from './types.js';

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

/** Contact fields treat a blank string as "not provided". */
const blankToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

const email = z.preprocess(
  blankToNull,
  z.string().trim().max(254).pipe(z.email('Enter a valid email address')).nullable(),
);

const phone = z.preprocess(
  blankToNull,
  z
    .string()
    .trim()
    .regex(/^\+?[\d\s().-]{7,25}$/, 'Enter a valid phone number')
    .refine((v) => v.replace(/\D/g, '').length >= 7, 'Enter a valid phone number')
    .nullable(),
);

const oneOf = <const T extends readonly [string, ...string[]]>(label: string, values: T) =>
  z.enum(values, { error: `${label} must be one of: ${values.join(', ')}` });

const id = z.number().int().positive();

export const createRequestSchema = z.strictObject({
  customerName: text('Customer name', 120),
  title: text('Title', 160),
  description: text('Description', 5000),
  priority: oneOf('Priority', PRIORITIES).default('medium'),
  contactEmail: email.optional(),
  contactPhone: phone.optional(),
  assigneeId: id.nullable().optional(),
});

export const updateRequestSchema = z
  .strictObject({
    customerName: text('Customer name', 120).optional(),
    title: text('Title', 160).optional(),
    description: text('Description', 5000).optional(),
    priority: oneOf('Priority', PRIORITIES).optional(),
    status: oneOf('Status', STATUSES).optional(),
    contactEmail: email.optional(),
    contactPhone: phone.optional(),
    assigneeId: id.nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;

const limit = z.coerce.number().int().min(1).max(500).default(200);

export const idParam = z.coerce.number().int().positive();

export const requestFilters = z.object({
  status: oneOf('Status', STATUSES).optional(),
  priority: oneOf('Priority', PRIORITIES).optional(),
});
export const activityFilters = z.object({ requestId: idParam.optional(), limit });
export const integrationFilters = z.object({
  status: oneOf('Status', INTEGRATION_STATUSES).optional(),
  limit,
});
