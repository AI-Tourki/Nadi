import { expect, it } from 'vitest'
import { imageType } from '@/lib/image-type'

const bytes = (...parts: (string | number[])[]) => new Uint8Array(parts.flatMap((p) => typeof p === 'string' ? [...Buffer.from(p)] : p))

it('should recognise the three allowed types from their bytes', () => {
  expect(imageType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
  expect(imageType(bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png')
  expect(imageType(bytes('RIFF', [1, 2, 3, 4], 'WEBP'))).toBe('image/webp')
})
it('should refuse anything else, whatever it claims to be', () => {
  for (const content of ['<svg onload="alert(1)">', '<html>', 'GIF89a', 'RIFF1234WAVE', '']) expect(imageType(bytes(content))).toBeNull()
})
