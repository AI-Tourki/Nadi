import { expect, it } from 'vitest'
import ar from '../../messages/ar.json' with { type: 'json' }
import en from '../../messages/en.json' with { type: 'json' }
import { coverNumber, firstWords, langOf, pick } from '@/lib/text'

const keys = (value: object, path = ''): string[] =>
  Object.entries(value).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${path}${k}.`) : [`${path}${k}`]))

it('should have the same messages in both languages', () => {
  expect(keys(ar).sort()).toEqual(keys(en).sort())
})
it('should suggest opening words without cutting one in half', () => {
  expect(firstWords('Short thought.')).toBe('Short thought.')
  expect(firstWords('I trust the pigs so far, but I keep an eye on the milk and on Napoleon.', 30)).toBe('I trust the pigs so far, but…')
  expect(firstWords('أثق بالخنازير حتى الآن، تُرى هل سأغيّر رأيي؟', 24)).toBe('أثق بالخنازير حتى الآن…')
  expect(firstWords('a'.repeat(80), 10)).toBe(`${'a'.repeat(10)}…`)
})
it('should show what exists when a language is missing', () => {
  expect(pick('en', 'صلاة القلق', null)).toBe('صلاة القلق')
  expect(langOf('مزرعة Animal')).toBe('ar')
})
it('should give a book the same cover every time', () => {
  const id = '00000000-0000-4000-8000-000000000001'
  expect(coverNumber(id)).toBe(coverNumber(id))
  expect(new Set(Array.from({ length: 60 }, (_, i) => coverNumber(`${id}${i}`)))).toEqual(new Set([1, 2, 3, 4, 5, 6]))
})
