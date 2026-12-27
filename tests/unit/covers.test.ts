import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lacksCover, realCover } from '@/lib/covers'
import type { ChosenCover } from '@/lib/text'

const book = (title_ar: string | null, author_ar: string | null, title_en: string | null = null, author_en: string | null = null) =>
  ({ id: 'any', title_ar, author_ar, title_en, author_en, covers: [] as ChosenCover[] })
const animalFarm = book('مزرعة الحيوان', 'جورج أورويل', 'Animal Farm', 'George Orwell')
const lordOfTheRings = book('سيد الخواتم', 'ج. ر. ر. تولكين', 'The Lord of the Rings', 'J. R. R. Tolkien')
const prayer = book('صلاة القلق', 'محمد سمير ندا')

it('should show the cover in the asked language when both exist', () => {
  expect(realCover(animalFarm, 'ar')?.language).toBe('ar')
  expect(realCover(animalFarm, 'en')?.language).toBe('en')
})
it('should show the only cover there is when the asked language has none', () => {
  expect(realCover(prayer, 'en')).toMatchObject({ language: 'ar', credit: 'Masciliana, 2024' })
  expect(realCover(prayer, 'ar')?.credit).toBe('مسكيلياني، 2024')
})
it('should match when the initials and capitals were typed differently', () => {
  expect(realCover(book(null, null, 'the lord of the rings ', 'J.R.R. Tolkien'), 'en')).not.toBeNull()
})
it('should keep the cloth cover when the author differs or is missing', () => {
  expect(realCover(book(null, null, 'Animal Farm', 'Someone Else'), 'en')).toBeNull()
  expect(realCover(book(null, null, 'Animal Farm'), 'en')).toBeNull()
})
it('should point at files that exist when a cover is listed', () => {
  for (const known of [animalFarm, lordOfTheRings, prayer])
    for (const language of ['ar', 'en'] as const) expect(existsSync(`public${realCover(known, language)?.src}`)).toBe(true)
})

describe('covers that readers chose', () => {
  const chosen = (language: string, cover_id: number, source: string | null = `books/OL${cover_id}M`) => ({ language, cover_id, source })
  const both = { ...book('كتاب', null), covers: [chosen('ar', 1), chosen('en', 2)] }
  it('should show the one for the asked language, then the other, and link to its page', () => {
    expect(realCover(both, 'en')).toEqual({ src: '/api/covers/any/en?v=2', language: 'en', openLibrary: 'https://openlibrary.org/books/OL2M' })
    expect(realCover({ ...both, covers: [chosen('ar', 1)] }, 'en')).toMatchObject({ src: '/api/covers/any/ar?v=1', language: 'ar' })
  })
  it('should never replace one of ours, in either language', () => {
    expect(realCover({ ...animalFarm, covers: [chosen('ar', 1)] }, 'ar')?.src).toBe('/art/covers/animal-farm-ar.webp')
    expect(realCover({ ...prayer, covers: [chosen('en', 1)] }, 'en')?.src).toBe('/art/covers/prayer-of-anxiety-ar.webp')
  })
  it('should offer a choice only for a language without a cover, and never beside one of ours', () => {
    expect(lacksCover(book('كتاب', null), 'ar')).toBe(true)
    expect(lacksCover({ ...both, covers: [chosen('ar', 1)] }, 'en')).toBe(true)
    expect(lacksCover(both, 'en')).toBe(false)
    expect(lacksCover(prayer, 'en')).toBe(false)
  })
})
