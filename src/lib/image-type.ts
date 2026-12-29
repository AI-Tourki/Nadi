export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
/** What our server takes for a cover. The browser makes a phone's larger photo smaller before sending it. */
export const COVER_MAX_BYTES = 3 * 1024 * 1024
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** Type from the file's own bytes. The declared type is chosen by whoever sends the file. */
export function imageType(bytes: Uint8Array): (typeof AVATAR_TYPES)[number] | null {
  const starts = (signature: number[], at = 0) => signature.every((byte, i) => bytes[at + i] === byte)
  if (starts([0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp'
  return null
}
