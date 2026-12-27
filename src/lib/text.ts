import type { Locale } from '@/i18n/routing'

/** The language of something a person typed, for fonts, line height and screen readers. */
export function langOf(text: string): Locale {
  return /\p{Script=Arabic}/u.test(text) ? 'ar' : 'en'
}

/** The reader's language first, whatever exists otherwise. */
export function pick(locale: Locale, ar: string | null, en: string | null): string {
  return (locale === 'ar' ? ar ?? en : en ?? ar) ?? ''
}

/** An Open Library cover that the reader who added the book chose. */
export type ChosenCover = { language: string; cover_id: number; source: string | null }
export type BookFacts = {
  id: string; title_ar: string | null; title_en: string | null; author_ar: string | null; author_en: string | null
  covers: ChosenCover[]
}

export function bookText(book: Omit<BookFacts, 'covers'>, locale: Locale) {
  const title = pick(locale, book.title_ar, book.title_en)
  const other = locale === 'ar' ? book.title_en : book.title_ar
  return { title, otherTitle: other && other !== title ? other : null, author: pick(locale, book.author_ar, book.author_en) }
}

/** One of the six cloths. Hashed from the id, so a book keeps its cover. */
export function coverNumber(id: string): number {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return (hash % 6) + 1
}

/** The opening words, for a suggested title or a list row without one. Never cuts a word unless it is alone. */
export function firstWords(text: string, max = 60): string {
  const flat = text.trim().replace(/\s+/g, ' ')
  if ([...flat].length <= max) return flat
  const cut = [...flat].slice(0, max).join('')
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s.,،؛:;]+$/u, '')}…`
}
