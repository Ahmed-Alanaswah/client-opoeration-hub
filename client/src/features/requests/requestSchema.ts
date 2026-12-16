import { z } from 'zod';
import { PRIORITIES, STATUSES, type RequestInput } from '../../api/contracts';
import type { en } from '../../i18n/en';

export type ValidationMessage = keyof typeof en.validation;
export const message = (key: ValidationMessage) => key;

export const MAX_LENGTH = { customerName: 120, title: 160, description: 5000 };

const required = (field: keyof typeof MAX_LENGTH) =>
  z.string().trim().min(1, message('required')).max(MAX_LENGTH[field], message('tooLong'));

/**
 * Immediate feedback only; server/src/validation.ts is the authority. Messages are translation
 * keys, resolved on render.
 */
export const requestSchema = z
  .object({
    customerName: required('customerName'),
    title: required('title'),
    description: required('description'),
    contactEmail: z.string().trim().pipe(z.union([z.literal(''), z.email(message('email'))])),
    contactPhone: z
      .string()
      .trim()
      .regex(/^$|^(?=(?:\D*\d){7})\+?[\d\s().-]{7,25}$/, message('phone')),
    priority: z.enum(PRIORITIES),
    status: z.enum(STATUSES),
    assigneeId: z.string(),
  })
  .refine((v) => v.contactEmail || v.contactPhone, {
    path: ['contactEmail'],
    message: message('contactRequired'),
    when: () => true,
  });

export type RequestFormValues = z.infer<typeof requestSchema>;

export const toRequestInput = ({ assigneeId, ...values }: RequestFormValues): RequestInput => ({
  ...values,
  assigneeId: assigneeId ? Number(assigneeId) : null,
});
