import type { Locale } from '@/i18n/routing'
import type { BookFacts } from './text'

/** Either ours, with the publisher as `credit`, or one a reader chose, with the page on Open Library it comes from. */
export type RealCover = { src: string; language: Locale } & ({ credit: string; openLibrary?: never } | { openLibrary: string; credit?: never })
/** `abroad` names the publisher for readers of the other language, when it is the only cover they can see. */
type Edition = { src: string; credit: string; abroad?: string }
type Known = { names: [title: string, author: string][]; covers: Partial<Record<Locale, Edition>> }

// shortcut: a hand-kept list matched by title and author, move it to the database when the list outgrows a handful.
// Publishers have not licensed these images. To take one down, delete its line and its file.
const known: Known[] = [
  {
    names: [['Animal Farm', 'George Orwell'], ['مزرعة الحيوان', 'جورج أورويل']],
    covers: {
      ar: { src: '/art/covers/animal-farm-ar.webp', credit: 'المركز الثقافي العربي، 2014' },
      en: { src: '/art/covers/animal-farm-en.webp', credit: 'Secker & Warburg, 1945' },
    },
  },
  {
    names: [['The Lord of the Rings', 'J. R. R. Tolkien'], ['سيد الخواتم', 'ج. ر. ر. تولكين']],
    covers: {
      ar: { src: '/art/covers/lord-of-the-rings-ar.webp', credit: 'نهضة مصر، 2009، الجزء الأول' },
      en: { src: '/art/covers/lord-of-the-rings-en.webp', credit: 'HarperCollins' },
    },
  },
  {
    names: [['صلاة القلق', 'محمد سمير ندا']],
    covers: { ar: { src: '/art/covers/prayer-of-anxiety-ar.webp', credit: 'مسكيلياني، 2024', abroad: 'Masciliana, 2024' } },
  },
]

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** The cover we keep ourselves, in this language or in the other one. */
function keptCover(book: BookFacts, language: Locale): RealCover | null {
  const typed = [[book.title_ar, book.author_ar], [book.title_en, book.author_en]]
    .map(([title, author]) => title && author && `${plain(title)}|${plain(author)}`)
  const match = known.find(({ names }) => names.some(([title, author]) => typed.includes(`${plain(title)}|${plain(author)}`)))
  if (!match) return null
  const found = match.covers[language] ? language : language === 'ar' ? 'en' : 'ar'
  const cover = match.covers[found]
  return cover ? { src: cover.src, language: found, credit: (found !== language && cover.abroad) || cover.credit } : null
}

/** Ours first, then the one chosen for this language, then for the other. Null means the cloth cover. */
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

/** Whether a reader may still choose a cover for this language. Ours are never replaced. */
export function lacksCover(book: BookFacts, language: Locale): boolean {
  return !keptCover(book, language) && !book.covers.some((c) => c.language === language)
}
