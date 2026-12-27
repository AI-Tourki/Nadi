import 'server-only'
import sharp from 'sharp'
import { AVATAR_MAX_BYTES, imageType } from '@/lib/image-type'
import { AppError, check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'

const avatarPath = (userId: string) => `${userId}/avatar`

export async function uploadAvatar(db: Db, userId: string, file: Blob) {
  if (file.size > AVATAR_MAX_BYTES) throw new AppError('photo_too_large')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!imageType(bytes)) throw new AppError('photo_wrong_type')
  const { error } = await db.storage.from('avatars').upload(avatarPath(userId), await cleanCopy(bytes), { contentType: 'image/webp', upsert: true })
  if (error) throw storageError(error)
  await setAvatarVersion(db, userId, new Date().toISOString())
}

/**
 * Photos are public, and a phone writes the place and time into them. A fresh copy has none of that. It is turned upright first,
 * because the note saying which way is up goes too, and is large enough for the biggest place NADI shows it.
 */
async function cleanCopy(bytes: Uint8Array) {
  try {
    return await sharp(bytes, { limitInputPixels: 50_000_000 }).autoOrient()
      .resize(512, 512, { fit: 'inside', withoutEnlargement: true }).webp().toBuffer()
  } catch {
    throw new AppError('photo_wrong_type')
  }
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
