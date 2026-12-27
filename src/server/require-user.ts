import 'server-only'
import { getLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { createClient, currentUserId } from '@/lib/supabase/server'
import { findOwnProfile } from './people'

/** Signed in to an account that still exists. A deleted account's token lives on until it expires. */
export async function hasAccount(): Promise<boolean> {
  const userId = await currentUserId()
  return userId !== null && (await findOwnProfile(await createClient(), userId)) !== null
}

/** For pages that make no sense signed out. Sends people to sign in and brings them back to `path`. */
export async function requireUser(path: string) {
  const [db, userId, locale] = await Promise.all([createClient(), currentUserId(), getLocale()])
  const profile = userId && await findOwnProfile(db, userId)
  if (!userId || !profile) redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}${path}`)}`)
  return { db, userId, profile, reader: { userId, guestPlaces: {} } }
}
