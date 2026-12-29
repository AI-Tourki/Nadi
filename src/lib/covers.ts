import type { Locale } from '@/i18n/routing'
import { keptCovers } from './kept-covers'
import type { BookFacts } from './text'

/** Either ours, with the publisher as `credit`, or one a reader chose, with the page on Open Library it comes from. */
export type RealCover = { src: string; language: Locale } & ({ credit: string; openLibrary?: never } | { openLibrary: string; credit?: never })
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** The cover we keep ourselves, in this language or in the other one. */
function keptCover(book: BookFacts, language: Locale): RealCover | null {
  const typed = [[book.title_ar, book.author_ar], [book.title_en, book.author_en]]
    .map(([title, author]) => title && author && `${plain(title)}|${plain(author)}`)
  const match = keptCovers.find(({ names }) => names.some(([title, author]) => typed.includes(`${plain(title)}|${plain(author)}`)))
  if (!match) return null
  const found = match.covers[language] ? language : language === 'ar' ? 'en' : 'ar'
  const cover = match.covers[found]
  return cover ? { src: cover.src, language: found, credit: (found !== language && cover.abroad) || cover.credit } : null
}

/** Ours first, then the one chosen for this language, then for the other. Null means NADI's own poster. */
export function realCover(book: BookFacts, language: Locale): RealCover | null {
  const kept = keptCover(book, language)
  if (kept) return kept
  const chosen = book.covers.find((c) => c.language === language) ?? book.covers[0]
  if (!chosen) return null
  const found = chosen.language === 'ar' ? 'ar' : 'en'
  return {
    // The number makes browsers fetch a new cover at once when a removed one is replaced.
    src: `/api/covers/${book.id}/${found}?v=${chosen.cover_id}`,
    language: found,
    openLibrary: `https://openlibrary.org/${chosen.source ?? ''}`,
  }
}

/** Ours are never replaced, so no reader is offered a search for these. */
export function hasKeptCover(book: BookFacts): boolean {
  return keptCover(book, 'ar') !== null
}
