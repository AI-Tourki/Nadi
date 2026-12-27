import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { realCover } from '@/lib/covers'

const book = (title_ar: string | null, author_ar: string | null, title_en: string | null = null, author_en: string | null = null) =>
  ({ id: 'any', title_ar, author_ar, title_en, author_en })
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
