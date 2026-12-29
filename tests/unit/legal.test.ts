import { expect, it } from 'vitest'
import { legalText } from '@/legal'
import { signUpSchema } from '@/lib/schemas'

const pages = ['privacy', 'terms'] as const

it.each(pages)('should have the same parts in both languages (%s)', (page) => {
  const shape = (locale: 'ar' | 'en') => legalText(page, locale, null).blocks.map((b) => b.kind === 'list' ? `list ${b.items.length}` : b.kind === 'table' ? `table ${b.rows.map((r) => r.length)}` : b.kind)
  expect(shape('ar')).toEqual(shape('en'))
})

it('should call a text a draft until everything in it is filled in', () => {
  for (const page of pages) for (const locale of ['ar', 'en'] as const) {
    const { draft, blocks } = legalText(page, locale, 'hello@example.org')
    const words = blocks.flatMap((b) => ('text' in b ? [b.text] : 'items' in b ? b.items : [...b.head, ...b.rows.flat()])).join('\n')
    expect(draft).toBe(words.includes('['))
    expect(words).toContain('hello@example.org')
    expect(words).not.toMatch(/\[(CONTACT EMAIL|بريد التواصل)\]/)
  }
})

it('should refuse an account without the age and terms being confirmed', () => {
  const person = { email: 'a@example.org', password: 'long enough', displayName: 'A' }
  expect(signUpSchema.safeParse({ ...person, agreed: true }).success).toBe(true)
  for (const agreed of [false, undefined]) expect(signUpSchema.safeParse({ ...person, agreed }).success).toBe(false)
})
