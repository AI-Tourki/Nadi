import 'server-only'
import { imageType } from '@/lib/image-type'
import { AppError, check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'

const AVATAR_MAX_BYTES = 2 * 1024 * 1024
const avatarPath = (userId: string) => `${userId}/avatar`

export async function uploadAvatar(db: Db, userId: string, file: Blob) {
  if (file.size > AVATAR_MAX_BYTES) throw new AppError('photo_too_large')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const contentType = imageType(bytes)
  if (!contentType) throw new AppError('photo_wrong_type')
  const { error } = await db.storage.from('avatars').upload(avatarPath(userId), bytes, { contentType, upsert: true })
  if (error) throw storageError(error)
  await setAvatarVersion(db, userId, new Date().toISOString())
}

export async function removeAvatar(db: Db, userId: string) {
  const { error } = await db.storage.from('avatars').remove([avatarPath(userId)])
  if (error) throw storageError(error)
  await setAvatarVersion(db, userId, null)
}

async function setAvatarVersion(db: Db, userId: string, version: string | null) {
  unwrap(await db.from('profiles').update({ avatar_updated_at: version }).eq('id', userId).select('id').maybeSingle())
}

function storageError(error: Error) {
  console.error('Avatar storage failed', error.message)
  return new AppError('unexpected')
}

/** What deletion will do to each hosted club, to show before asking for confirmation. */
export async function getDeletionPreview(db: Db) {
  return unwrap(await db.rpc('account_deletion_preview'))
}

/**
 * Everything goes in an order that can be repeated: posts and clubs, then the photo, then the auth user, whose
 * removal cascades to the profile, shelf and journal. If a step fails the account still exists to try again.
 */
export async function deleteAccount(db: Db, userId: string, deleteAuthUser: (id: string) => Promise<void>) {
  try {
    check(await db.rpc('prepare_account_deletion'))
    await removeAvatar(db, userId)
    await deleteAuthUser(userId)
  } catch (error) {
    console.error('Account deletion interrupted', error)
    throw new AppError('deletion_interrupted')
  }
}
