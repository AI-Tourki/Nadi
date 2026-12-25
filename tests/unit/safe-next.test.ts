import { describe, expect, it } from 'vitest'
import { safeNext } from '@/lib/safe-next'

describe('safeNext', () => {
  it.each(['/ar', '/en/clubs/1?section=2#top'])('should keep %s when it is a path on this site', (path) => {
    expect(safeNext(path, '/ar')).toBe(path)
  })

  it.each([
    'https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', '/.//evil.example', '\\\\evil.example',
    'javascript:alert(1)', 'ar', '', undefined, null, ['/en'], `/${'a'.repeat(600)}`,
  ])('should fall back when given %s', (value) => {
    expect(safeNext(value, '/ar')).toBe('/ar')
  })
})
