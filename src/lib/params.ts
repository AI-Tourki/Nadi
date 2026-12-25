import { notFound } from 'next/navigation'
import { z } from 'zod'

/** An id from the address. Anything else is a page that does not exist, not a database error. */
export function idParam(value: string): string {
  if (!z.uuid().safeParse(value).success) notFound()
  return value
}

/** One value from the query string; repeated parameters are ignored. */
export function one(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}
