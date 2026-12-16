import { z } from 'zod';
import { PRIORITIES, STATUSES } from '../../shared/domain.js';
import { idFromQuery, oneOf, positiveId, requiredText } from '../../shared/validation.js';
import { SLA_STATUSES } from '../sla/sla.repository.js';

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

export const createRequestSchema = z.strictObject({
  customerName: requiredText('Customer name', 120),
  title: requiredText('Title', 160),
  description: requiredText('Description', 5000),
  priority: oneOf('Priority', PRIORITIES).default('medium'),
  contactEmail: email.optional(),
  contactPhone: phone.optional(),
  assigneeId: positiveId.nullable().optional(),
});

export const updateRequestSchema = z
  .strictObject({
    customerName: requiredText('Customer name', 120).optional(),
    title: requiredText('Title', 160).optional(),
    description: requiredText('Description', 5000).optional(),
    priority: oneOf('Priority', PRIORITIES).optional(),
    status: oneOf('Status', STATUSES).optional(),
    contactEmail: email.optional(),
    contactPhone: phone.optional(),
    assigneeId: positiveId.nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;

/** `open` stands for every status except completed. */
export const requestFilters = z.object({
  status: oneOf('Status', [...STATUSES, 'open']).optional(),
  priority: oneOf('Priority', PRIORITIES).optional(),
  sla: oneOf('SLA status', SLA_STATUSES).optional(),
  assignee: z
    .union([z.literal('unassigned'), idFromQuery], {
      error: 'Assignee must be "unassigned" or a team member id',
    })
    .optional(),
});
export type RequestFilters = z.infer<typeof requestFilters>;
