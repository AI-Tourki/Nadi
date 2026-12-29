import 'server-only'
import sharp from 'sharp'
import { env } from '@/lib/env'
import { AVATAR_MAX_BYTES } from '@/lib/image-type'
import { AppError, check, unwrap } from '@/lib/result'
import type { Db } from '@/lib/supabase/server'
import { cleanCopy } from './clean-image'

const avatarPath = (userId: string) => `${userId}/avatar`
const AVATAR_SIDE = 512

export async function uploadAvatar(db: Db, userId: string, file: Blob) {
  if (file.size > AVATAR_MAX_BYTES) throw new AppError('photo_too_large')
  const photo = await cleanCopy(new Uint8Array(await file.arrayBuffer()), AVATAR_SIDE, AVATAR_SIDE)
  const { error } = await db.storage.from('avatars').upload(avatarPath(userId), photo, { contentType: 'image/webp', upsert: true })
  if (error) throw storageError(error)
  await setAvatarVersion(db, userId, new Date().toISOString())
}

/**
 * The stored photo, or null unless it is what `uploadAvatar` makes: one WebP picture within 512 by 512. Only its first bytes are
 * read to tell, never the whole picture, so a huge one costs our server nothing either. The bucket takes no file above 2 MB.
 */
export async function readAvatar(userId: string, version: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const response = await fetch(`${env.supabaseUrl}/storage/v1/object/public/avatars/${avatarPath(userId)}?v=${version}`, {
    signal: AbortSignal.timeout(8_000), cache: 'no-store', redirect: 'error',
  })
  if (!response.ok) return null
  const bytes = new Uint8Array(await response.arrayBuffer())
  const { format, width, height, pages } = await sharp(bytes).metadata().catch(() => ({ format: null, width: 0, height: 0, pages: 0 }))
  return format === 'webp' && (pages ?? 1) === 1 && width <= AVATAR_SIDE && height <= AVATAR_SIDE ? bytes : null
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
