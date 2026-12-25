'use server'

import { getTranslations } from 'next-intl/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { AppError, check, unwrap, type Result } from '@/lib/result'
import { profileSchema } from '@/lib/schemas'
import { deleteAuthUser } from '@/lib/supabase/admin'
import * as account from '@/server/account'
import { runAsUser } from './run'

export async function updateProfile(input: z.input<typeof profileSchema>): Promise<Result> {
  return runAsUser(profileSchema, input, async (db, p, userId) => {
    unwrap(await db.from('profiles').update({
      display_name: p.displayName, bio: p.bio, preferred_languages: p.preferredLanguages,
      show_shelves: p.showShelves, show_progress: p.showProgress, show_clubs: p.showClubs,
    }).eq('id', userId).select('id').maybeSingle())
    return null
  })
}

/** Expects the file in the form field "photo". */
export async function uploadAvatar(form: FormData): Promise<Result<void>> {
  return runAsUser(z.instanceof(Blob), form.get('photo'), (db, file, userId) => account.uploadAvatar(db, userId, file))
}

export async function removeAvatar(): Promise<Result<void>> {
  return runAsUser(z.null(), null, (db, _input, userId) => account.removeAvatar(db, userId))
}

/** Permanent. The person types the confirmation word shown in their language. */
export async function deleteAccount(confirmation: string): Promise<Result> {
  const t = await getTranslations('deleteAccount')
  const result = await runAsUser(z.string(), confirmation, async (db, typed, userId) => {
    if (typed.trim() !== t('confirmWord')) throw new AppError('invalid_input')
    await account.deleteAccount(db, userId, deleteAuthUser)
    await db.auth.signOut({ scope: 'local' }) // Clears the cookies; the session itself is already gone.
    return null
  })
  if (result.ok) revalidatePath('/', 'layout')
  return result
}

/** One row, or everything unread when no id is given. */
export async function markActivityRead(notificationId?: string): Promise<Result> {
  return runAsUser(z.uuid().optional(), notificationId, async (db, id, userId) => {
    const unread = db.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', userId).is('read_at', null)
    check(await (id ? unread.eq('id', id) : unread))
    return null
  })
}
