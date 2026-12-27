export const errorCodes = [
  'not_signed_in', 'not_allowed', 'not_found', 'invalid_input', 'rate_limited', 'unexpected',
  'invalid_section', 'sections_exist', 'different_book', 'book_not_finished',
  'membership_removed', 'club_archived', 'post_removed',
  'wrong_credentials', 'email_not_confirmed', 'weak_password', 'same_password',
  'cover_exists', 'cover_removed', 'covers_unavailable',
  'photo_too_large', 'photo_wrong_type', 'deletion_interrupted',
] as const
export type ErrorCode = (typeof errorCodes)[number]

/** What every Server Action returns. `fields` names the inputs that failed validation. */
export type Result<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorCode; fields?: string[] }

/** An expected failure with a code the interface can explain. */
export class AppError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code)
  }
}

type DbError = { code?: string; message: string }

export function toAppError(error: DbError): AppError {
  // P0001: raised on purpose by our database functions, with the code as the message.
  if (error.code === 'P0001' && (errorCodes as readonly string[]).includes(error.message)) {
    return new AppError(error.message as ErrorCode)
  }
  if (error.code === '42501') return new AppError('not_allowed')
  // Check, not-null and type violations: the input was wrong, not the server. Foreign key: gone or never existed.
  if (error.code && ['23514', '23502', '22P02', '22023'].includes(error.code)) return new AppError('invalid_input')
  if (error.code === '23503') return new AppError('not_found')
  console.error('Unexpected database error', error.code, error.message)
  return new AppError('unexpected')
}

/** Data from a Supabase response, or an AppError. */
export function unwrap<T>(response: { data: T; error: DbError | null }): NonNullable<T> {
  if (response.error) throw toAppError(response.error)
  if (response.data === null || response.data === undefined) throw new AppError('not_found')
  return response.data
}

/** For writes and lookups that legitimately return nothing. */
export function check<T>(response: { data: T; error: DbError | null }): T {
  if (response.error) throw toAppError(response.error)
  return response.data
}
