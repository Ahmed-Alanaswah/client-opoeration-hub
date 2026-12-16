export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly code: string,
    message: string,
    readonly details?: FieldError[],
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new AppError(404, 'NOT_FOUND', `${what} was not found`);

export const invalid = (details: FieldError[]) =>
  new AppError(400, 'VALIDATION_ERROR', 'The request contains invalid data', details);

/** The request is valid, but the current state of the record does not allow it. */
export const conflict = (code: string, message: string) => new AppError(409, code, message);
