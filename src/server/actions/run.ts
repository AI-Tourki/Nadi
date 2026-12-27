import 'server-only'
import { refresh } from 'next/cache'
import type { z } from 'zod'
import { AppError, type Result } from '@/lib/result'
import { createClient, currentUserId, type Db } from '@/lib/supabase/server'

function invalid(error: z.ZodError): Result<never> {
  return { ok: false, error: 'invalid_input', fields: [...new Set(error.issues.map((i) => i.path.join('.')))] }
}

function failed(error: unknown): Result<never> {
  if (error instanceof AppError) return { ok: false, error: error.code }
  console.error(error)
  return { ok: false, error: 'unexpected' }
}

/** Every mutation by a reader: signed in, input checked, then done as that reader under row level security. */
export async function runAsUser<S extends z.ZodType, T>(
  schema: S, input: unknown, work: (db: Db, data: z.output<S>, userId: string) => Promise<T>,
): Promise<Result<T>> {
  try {
    const userId = await currentUserId()
    if (!userId) return { ok: false, error: 'not_signed_in' }
    const parsed = schema.safeParse(input)
    if (!parsed.success) return invalid(parsed.error)
    const data = await work(await createClient(), parsed.data, userId)
    refresh()
    return { ok: true, data }
  } catch (error) {
    // The page is behind on the book's sections. The reader needs them as they are to go on, and keeps what they typed.
    if (error instanceof AppError && ['invalid_section', 'sections_in_use'].includes(error.code)) refresh()
    return failed(error)
  }
}

/** For the few actions guests may call. */
export async function runAsAnyone<S extends z.ZodType, T>(
  schema: S, input: unknown, work: (data: z.output<S>) => Promise<T>,
): Promise<Result<T>> {
  try {
    const parsed = schema.safeParse(input)
    return parsed.success ? { ok: true, data: await work(parsed.data) } : invalid(parsed.error)
  } catch (error) {
    return failed(error)
  }
}
