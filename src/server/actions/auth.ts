'use server'

import type { AuthError } from '@supabase/supabase-js'
import { getLocale } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { z } from 'zod'
import { env } from '@/lib/env'
import { AppError, type Result } from '@/lib/result'
import { safeNext } from '@/lib/safe-next'
import { changePasswordSchema, emailSchema, newPasswordSchema, signInSchema, signUpSchema } from '@/lib/schemas'
import { createClient, type Db } from '@/lib/supabase/server'
import { runAsAnyone, runAsUser } from './run'

function toAuthError(error: AuthError): AppError {
  switch (error.code) {
    case 'invalid_credentials': return new AppError('wrong_credentials')
    case 'email_not_confirmed': return new AppError('email_not_confirmed')
    case 'user_already_exists': return new AppError('email_taken')
    case 'weak_password': return new AppError('weak_password')
    case 'same_password': return new AppError('same_password')
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return new AppError('rate_limited')
    case 'session_not_found':
    case 'user_not_found': return new AppError('not_signed_in')
    default:
      console.error('Unexpected auth error', error.code, error.message)
      return new AppError('unexpected')
  }
}

/** Where an emailed link lands. The page to continue to travels inside it. */
function confirmUrl(next: string) {
  return `${env.siteUrl}/auth/confirm?next=${encodeURIComponent(next)}`
}

async function home() {
  return `/${await getLocale()}`
}

/**
 * Returns the address to look for our email at, or redirects to `next` when Supabase signs the person in at once.
 * Which one depends on "Confirm email" in the project's Auth settings. With it on, an address that already has an
 * account gets the same answer as a new one. With it off, Supabase says it is taken, and hiding that would leave
 * its owner waiting for an email that never comes.
 */
export async function signUp(input: z.input<typeof signUpSchema>): Promise<Result<{ email: string }>> {
  const result = await runAsAnyone(signUpSchema, input, async ({ email, password, displayName, next }) => {
    const target = safeNext(next, await home())
    const { data, error } = await (await createClient()).auth.signUp({
      email, password,
      options: { data: { display_name: displayName }, emailRedirectTo: confirmUrl(target) },
    })
    if (error) throw toAuthError(error)
    return { email, signedInTo: data.session && target }
  })
  if (!result.ok) return result
  if (!result.data.signedInTo) return { ok: true, data: { email: result.data.email } }
  revalidatePath('/', 'layout') // Drops anything the browser prefetched as a guest.
  redirect(result.data.signedInTo)
}

export async function resendConfirmation(input: z.input<typeof emailSchema>): Promise<Result> {
  return runAsAnyone(emailSchema, input, async ({ email, next }) => {
    const { error } = await (await createClient()).auth.resend({
      type: 'signup', email, options: { emailRedirectTo: confirmUrl(safeNext(next, await home())) },
    })
    if (error) throw toAuthError(error)
    return null
  })
}

/** Redirects to `next` on success, so it only ever returns a failure. */
export async function signIn(input: z.input<typeof signInSchema>): Promise<Result> {
  const result = await runAsAnyone(signInSchema, input, async ({ email, password, next }) => {
    const { error } = await (await createClient()).auth.signInWithPassword({ email, password })
    if (error) throw toAuthError(error)
    return safeNext(next, await home())
  })
  if (!result.ok) return result
  revalidatePath('/', 'layout') // Drops anything the browser prefetched as a guest.
  redirect(result.data)
}

export async function signOut(): Promise<void> {
  // This browser only; other devices stay signed in.
  const { error } = await (await createClient()).auth.signOut({ scope: 'local' })
  if (error) console.error('Sign-out could not reach the auth server', error.message)
  revalidatePath('/', 'layout')
  redirect(`${await home()}/sign-in?status=signed-out`)
}

/** Says nothing about whether the address has an account. */
export async function requestPasswordReset(input: z.input<typeof emailSchema>): Promise<Result> {
  return runAsAnyone(emailSchema, input, async ({ email, next }) => {
    const base = await home()
    const target = `${base}/new-password?next=${encodeURIComponent(safeNext(next, base))}`
    const { error } = await (await createClient()).auth.resetPasswordForEmail(email, { redirectTo: confirmUrl(target) })
    if (error) throw toAuthError(error)
    return null
  })
}

/** After following a reset link, which signs the person in. */
export async function setNewPassword(input: z.input<typeof newPasswordSchema>): Promise<Result<{ next: string }>> {
  return runAsUser(newPasswordSchema, input, async (db, { password, next }) => {
    const { error } = await db.auth.updateUser({ password })
    if (error) throw toAuthError(error)
    await endOtherSessions(db)
    return { next: safeNext(next, await home()) }
  })
}

export async function changePassword(input: z.input<typeof changePasswordSchema>): Promise<Result> {
  return runAsUser(changePasswordSchema, input, async (db, { currentPassword, password }) => {
    const { data } = await db.auth.getUser()
    if (!data.user?.email) throw new AppError('not_signed_in')
    // Proves it is them, and gives the fresh session that changing a password requires.
    const signedIn = await db.auth.signInWithPassword({ email: data.user.email, password: currentPassword })
    if (signedIn.error) throw toAuthError(signedIn.error)
    const { error } = await db.auth.updateUser({ password })
    if (error) throw toAuthError(error)
    await endOtherSessions(db)
    return null
  })
}

/** Whoever knew the old password should not stay signed in with it. */
async function endOtherSessions(db: Db) {
  const { error } = await db.auth.signOut({ scope: 'others' })
  if (error) console.error('Could not end other sessions', error.message)
}
