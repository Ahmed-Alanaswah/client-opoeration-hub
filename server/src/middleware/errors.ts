import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError, invalid, notFound } from '../shared/errors.js';

export const unknownRoute: RequestHandler = (req) => {
  throw notFound(`${req.method} ${req.baseUrl}${req.path}`);
};

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) {
    return invalid(err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
  }
  // Body-parser errors (malformed JSON, oversized payload) carry a 4xx status.
  const status = (err as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return new AppError(status, 'BAD_REQUEST', (err as Error).message);
  }
  console.error('[error] unexpected failure', err);
  return new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const { httpStatus, code, message, details } = toAppError(err);
  res.status(httpStatus).json({ error: { code, message, ...(details && { details }) } });
};
