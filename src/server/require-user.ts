import 'server-only'
import { getLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { createClient, currentProfile } from '@/lib/supabase/server'

/** For pages that make no sense signed out. Sends people to sign in and brings them back to `path`. */
export async function requireUser(path: string) {
  const [db, profile, locale] = await Promise.all([createClient(), currentProfile(), getLocale()])
  if (!profile) redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}${path}`)}`)
  return { db, userId: profile.id, profile, reader: { userId: profile.id, guestPlaces: {} } }
}
