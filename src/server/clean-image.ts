import 'server-only'
import sharp from 'sharp'
import { imageType } from '@/lib/image-type'
import { AppError } from '@/lib/result'

/**
 * Photos are public, and a phone writes the place and time into them. A fresh copy has none of that. It is turned upright first,
 * because the note saying which way is up goes too, and is large enough for the biggest place NADI shows it.
 * `solid` puts white under anything see-through.
 */
export async function cleanCopy(bytes: Uint8Array, width: number, height: number, { quality = 80, solid = false } = {}) {
  if (!imageType(bytes)) throw new AppError('photo_wrong_type')
  try {
    const copy = sharp(bytes, { limitInputPixels: 50_000_000 }).autoOrient().resize(width, height, { fit: 'inside', withoutEnlargement: true })
    return await (solid ? copy.flatten({ background: '#fff' }) : copy).webp({ quality }).toBuffer()
  } catch {
    throw new AppError('photo_wrong_type')
  }
}
