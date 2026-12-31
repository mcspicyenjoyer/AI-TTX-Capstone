import { AppError } from './errors.js';

export const privateHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

// Neither listener should include a schema diagnostic, input or exception in a response.
export function publicError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error && 'statusCode' in error && error.statusCode === 413)
    return new AppError(
      413,
      'PAYLOAD_TOO_LARGE',
      'This is too large to save. Use a smaller file or shorten your review.',
    );
  if (
    error instanceof Error &&
    ('validation' in error ||
      ('statusCode' in error && [400, 413, 415].includes(Number(error.statusCode))))
  )
    return new AppError(
      400,
      'INVALID_INPUT',
      'Some information is missing or in the wrong format. Check what you entered and try again.',
    );
  return new AppError(
    500,
    'INTERNAL_ERROR',
    'The operation could not be completed. Reload to check its status.',
  );
}
