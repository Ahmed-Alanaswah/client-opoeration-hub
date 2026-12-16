const ERROR_CODES = [
  'NETWORK',
  'VALIDATION_ERROR',
  'BAD_REQUEST',
  'NOT_FOUND',
  'INTERNAL_ERROR',
  'ALREADY_ASSIGNED',
  'REQUEST_COMPLETED',
  'NO_ELIGIBLE_MEMBERS',
  'ALREADY_DELIVERED',
  'DELIVERY_IN_PROGRESS',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** `message` is English text for developers; the interface translates `code` instead. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details: { field: string }[] = [],
  ) {
    super(message);
  }
}

/** Maps any failure to a code the interface can translate. */
export const errorCode = (error: Error): ErrorCode =>
  (error instanceof ApiError && ERROR_CODES.find((code) => code === error.code)) || 'INTERNAL_ERROR';
