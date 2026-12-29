import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hasKeptCover, realCover } from '@/lib/covers'
import { keptCovers } from '@/lib/kept-covers'
import type { ChosenCover } from '@/lib/text'

const book = (title_ar: string | null, author_ar: string | null, title_en: string | null = null, author_en: string | null = null) =>
  ({ id: 'any', title_ar, author_ar, title_en, author_en, covers: [] as ChosenCover[] })
const animalFarm = book('مزرعة الحيوان', 'جورج أورويل', 'Animal Farm', 'George Orwell')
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
it('should keep the poster when the author differs or is missing', () => {
  expect(realCover(book(null, null, 'Animal Farm', 'Someone Else'), 'en')).toBeNull()
  expect(realCover(book(null, null, 'Animal Farm'), 'en')).toBeNull()
})
it('should have a file behind every cover, and no file without a cover', () => {
  const listed = keptCovers.flatMap(({ covers }) => Object.values(covers).map(({ src }) => src))
  expect(readdirSync('public/art/covers').map((file) => `/art/covers/${file}`).sort()).toEqual([...listed].sort())
})

describe('covers that readers chose', () => {
  const chosen = (language: string, cover_id: number, source: string | null = `books/OL${cover_id}M`) => ({ language, cover_id, source, uploaded: false })
  const both = { ...book('كتاب', null), covers: [chosen('ar', 1), chosen('en', 2)] }
  it('should show the one for the asked language, then the other, and link to its page', () => {
    expect(realCover(both, 'en')).toEqual({ src: '/api/covers/any/en?v=2', language: 'en', openLibrary: 'https://openlibrary.org/books/OL2M' })
    expect(realCover({ ...both, covers: [chosen('ar', 1)] }, 'en')).toMatchObject({ src: '/api/covers/any/ar?v=1', language: 'ar' })
  })
  it('should not credit Open Library with a reader\'s own picture', () => {
    expect(realCover({ ...both, covers: [{ ...chosen('en', 2_000_000_001, null), uploaded: true }] }, 'en')).toEqual({ src: '/api/covers/any/en?v=2000000001', language: 'en' })
  })
  it('should never replace one of ours, in either language', () => {
    expect(realCover({ ...animalFarm, covers: [chosen('ar', 1)] }, 'ar')?.src).toBe('/art/covers/animal-farm-ar.webp')
    expect(realCover({ ...prayer, covers: [chosen('en', 1)] }, 'en')?.src).toBe('/art/covers/prayer-of-anxiety-ar.webp')
  })
  it('should tell ours apart, so nobody is offered a search for those', () => {
    expect(hasKeptCover(both)).toBe(false)
    expect(hasKeptCover(prayer)).toBe(true)
  })
})
